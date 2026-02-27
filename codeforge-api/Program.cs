using CodeForge.Api.Data;
using CodeForge.Api.Hubs;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using System.Security.Claims;
using System.IdentityModel.Tokens.Jwt;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
// Configure Database (Using InMemory for MVP testing simplicity before real PG)
builder.Services.AddDbContext<CodeForgeDbContext>(options =>
    options.UseInMemoryDatabase("CodeForgeDb"));

// Configure CORS for Next.js frontend
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowNextJs", policy =>
    {
        policy.SetIsOriginAllowed(origin => true) // Allow Next.js & Tauri Desktop & 127.0.0.1
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials(); // Required for SignalR
    });
});

// Add SignalR (JSON by default for maximum compatibility with Tauri/Browsers)
builder.Services.AddSignalR();

// JWT Configuration for SignalR and API
var jwtKey = "CodeForge32ByteSuperSecretKey123!@#";

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = false,
            ValidateAudience = false,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
        };
        // Extract token from query string for SignalR WebSockets
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var accessToken = context.Request.Query["access_token"];
                var path = context.HttpContext.Request.Path;
                if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/ws/v1/collaboration"))
                {
                    context.Token = accessToken;
                }
                return Task.CompletedTask;
            }
        };
    });
builder.Services.AddAuthorization();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    // Enable developer exception page or other generic dev tools
}

app.UseCors("AllowNextJs");

app.UseAuthentication();
app.UseAuthorization();

// Map SignalR Hub
app.MapHub<CollaborationHub>("/ws/v1/collaboration");

// --- Minimal APIs for MVP ---
// Basic test endpoint
app.MapGet("/api/health", () => Results.Ok(new { Status = "Healthy", Version = "1.0.0" }));

// Mock GitHub Auth Login (Phase 3)
app.MapPost("/api/v1/auth/mock-github-login", async (CodeForgeDbContext db) => {
    var userId = Guid.NewGuid();
    var user = new CodeForge.Api.Models.User { 
        Id = userId, 
        Username = "nuri_dev_" + new Random().Next(100, 999), 
        GitHubId = "github_id_" + new Random().Next(100,999) 
    };
    db.Users.Add(user);
    await db.SaveChangesAsync();

    var tokenHandler = new JwtSecurityTokenHandler();
    var key = Encoding.UTF8.GetBytes("CodeForge32ByteSuperSecretKey123!@#");
    var tokenDescriptor = new SecurityTokenDescriptor
    {
        Subject = new ClaimsIdentity(new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.Username)
        }),
        Expires = DateTime.UtcNow.AddDays(7),
        SigningCredentials = new SigningCredentials(new SymmetricSecurityKey(key), SecurityAlgorithms.HmacSha256Signature)
    };
    var token = tokenHandler.CreateToken(tokenDescriptor);
    return Results.Ok(new { token = tokenHandler.WriteToken(token), user = user });
});

// Phase 4: Proper Email/Password Register
app.MapPost("/api/v1/auth/register", async (CodeForgeDbContext db, RegisterRequest req) => {
    if (await db.Users.AnyAsync(u => u.Email == req.Email))
        return Results.BadRequest(new { error = "Email address already in use." });

    var user = new CodeForge.Api.Models.User {
        Username = req.Username,
        Email = req.Email,
        PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password)
    };
    db.Users.Add(user);
    await db.SaveChangesAsync();
    return Results.Ok(new { message = "User registered successfully." });
});

// Phase 4: Proper Email/Password Login
app.MapPost("/api/v1/auth/login", async (CodeForgeDbContext db, LoginRequest req) => {
    var user = await db.Users.FirstOrDefaultAsync(u => u.Email == req.Email);
    if (user == null || string.IsNullOrEmpty(user.PasswordHash) || !BCrypt.Net.BCrypt.Verify(req.Password, user.PasswordHash))
        return Results.BadRequest(new { error = "Invalid email or password." });

    var tokenHandler = new JwtSecurityTokenHandler();
    var key = Encoding.UTF8.GetBytes("CodeForge32ByteSuperSecretKey123!@#");
    var tokenDescriptor = new SecurityTokenDescriptor
    {
        Subject = new ClaimsIdentity(new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.Username),
            new Claim(ClaimTypes.Email, user.Email)
        }),
        Expires = DateTime.UtcNow.AddDays(7),
        SigningCredentials = new SigningCredentials(new SymmetricSecurityKey(key), SecurityAlgorithms.HmacSha256Signature)
    };
    var token = tokenHandler.CreateToken(tokenDescriptor);
    return Results.Ok(new { token = tokenHandler.WriteToken(token), user = new { id = user.Id, username = user.Username, email = user.Email } });
});

// Create Server
app.MapPost("/api/v1/servers", async (CodeForgeDbContext db) => {
    var server = new CodeForge.Api.Models.Server { Name = "New Server CodeForge" };
    db.Servers.Add(server);
    await db.SaveChangesAsync();
    return Results.Created($"/api/v1/servers/{server.Id}", server);
});

// Get Channels
app.MapGet("/api/v1/servers/{serverId:guid}/channels", async (Guid serverId, CodeForgeDbContext db) => {
    var channels = await db.Channels.Where(c => c.ServerId == serverId).ToListAsync();
    return Results.Ok(channels);
});

// Create Channel
app.MapPost("/api/v1/servers/{serverId:guid}/channels", async (Guid serverId, CreateChannelRequest req, CodeForgeDbContext db) => {
    var channel = new CodeForge.Api.Models.Channel 
    { 
        ServerId = serverId,
        Name = req.Name ?? "yeni-kanal",
        Type = req.Type ?? "Code",
        IsPrivate = false
    };
    db.Channels.Add(channel);
    await db.SaveChangesAsync();
    return Results.Created($"/api/v1/channels/{channel.Id}", channel);
});
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<CodeForgeDbContext>();
    if (!db.Servers.Any())
    {
        var defaultServerId = Guid.Parse("00000000-0000-0000-0000-000000000001");
        var defaultServer = new CodeForge.Api.Models.Server { Id = defaultServerId, Name = "Dream Team Server" };
        db.Servers.Add(defaultServer);
        
        // Seed default channels to match the previous hardcoded UI
        db.Channels.Add(new CodeForge.Api.Models.Channel { Id = Guid.Parse("00000000-0000-0000-0000-000000000001"), ServerId = defaultServerId, Name = "general-ui", Type = "Code" });
        db.Channels.Add(new CodeForge.Api.Models.Channel { Id = Guid.NewGuid(), ServerId = defaultServerId, Name = "backend-api", Type = "Code" });
        db.Channels.Add(new CodeForge.Api.Models.Channel { Id = Guid.NewGuid(), ServerId = defaultServerId, Name = "Standup Room", Type = "Voice" });
        
        db.SaveChanges();
    }
}

app.Run();

public class CreateChannelRequest {
    public string Name { get; set; } = string.Empty;
    public string Type { get; set; } = "Code";
}




public class RegisterRequest {
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}

public class LoginRequest {
    public string Email { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}
