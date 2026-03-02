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
// Configure Database (Using PostgreSQL)
builder.Services.AddDbContext<CodeForgeDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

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
builder.Services.AddControllers();
builder.Services.AddHttpClient();

// Register Business Services
builder.Services.AddScoped<CodeForge.Api.Services.IAuthService, CodeForge.Api.Services.AuthService>();
builder.Services.AddScoped<CodeForge.Api.Services.IServerService, CodeForge.Api.Services.ServerService>();
builder.Services.AddScoped<CodeForge.Api.Services.IChannelService, CodeForge.Api.Services.ChannelService>();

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

// Map Controllers and SignalR Hub
app.MapControllers();
app.MapHub<CollaborationHub>("/ws/v1/collaboration");

// Basic test endpoint (kept for quick health check)
app.MapGet("/api/health", () => Results.Ok(new { Status = "Healthy", Version = "1.0.0" }));
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<CodeForgeDbContext>();
    
    // Automatically apply pending migrations to the PostgreSQL database
    db.Database.Migrate();

    if (!db.Servers.Any())
    {
        var defaultServerId = Guid.Parse("00000000-0000-0000-0000-000000000001");
        var defaultServer = new CodeForge.Api.Models.Server { Id = defaultServerId, Name = "Dream Team Server", OwnerId = Guid.NewGuid() };
        db.Servers.Add(defaultServer);
        
        // Seed default channels to match the previous hardcoded UI
        db.Channels.Add(new CodeForge.Api.Models.Channel { Id = Guid.Parse("00000000-0000-0000-0000-000000000001"), ServerId = defaultServerId, Name = "general-ui", Type = "Code" });
        db.Channels.Add(new CodeForge.Api.Models.Channel { Id = Guid.NewGuid(), ServerId = defaultServerId, Name = "backend-api", Type = "Code" });
        db.Channels.Add(new CodeForge.Api.Models.Channel { Id = Guid.NewGuid(), ServerId = defaultServerId, Name = "Standup Room", Type = "Voice" });
        
        db.SaveChanges();
    }
}

app.Run();
