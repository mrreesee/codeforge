using CodeForge.Api.Data;
using CodeForge.Api.DTOs;
using CodeForge.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace CodeForge.Api.Services
{
    public interface IAuthService
    {
        Task<object?> RegisterAsync(RegisterRequest req);
        Task<object?> LoginAsync(LoginRequest req);
        Task<object?> GitHubLoginAsync(string code);
    }

    public class AuthService : IAuthService
    {
        private readonly CodeForgeDbContext _db;
        private readonly IConfiguration _config;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly string _jwtKey = "CodeForge32ByteSuperSecretKey123!@#";

        public AuthService(CodeForgeDbContext db, IConfiguration config, IHttpClientFactory httpClientFactory)
        {
            _db = db;
            _config = config;
            _httpClientFactory = httpClientFactory;
        }

        public async Task<object?> RegisterAsync(RegisterRequest req)
        {
            if (await _db.Users.AnyAsync(u => u.Email == req.Email))
            {
                return new { error = "Email address already in use." };
            }

            var user = new User
            {
                Username = req.Username,
                Email = req.Email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password)
            };

            _db.Users.Add(user);
            await _db.SaveChangesAsync();

            return new { message = "User registered successfully." };
        }

        public async Task<object?> LoginAsync(LoginRequest req)
        {
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == req.Email);
            if (user == null || string.IsNullOrEmpty(user.PasswordHash) || !BCrypt.Net.BCrypt.Verify(req.Password, user.PasswordHash))
            {
                return new { error = "Invalid email or password." };
            }

            return GenerateAuthResponse(user);
        }

        public async Task<object?> GitHubLoginAsync(string code)
        {
             var clientId = _config["Authentication:GitHub:ClientId"];
             var clientSecret = _config["Authentication:GitHub:ClientSecret"];

             // If mock credentials or default are used, fallback to Mock logic to not break local dev without real keys
             if (clientId == "YOUR_GITHUB_CLIENT_ID" || string.IsNullOrEmpty(clientId))
             {
                 var mockUserId = Guid.NewGuid();
                 var mockUser = new User { 
                     Id = mockUserId, 
                     Username = "nuri_dev_" + new Random().Next(100, 999), 
                     GitHubId = "github_id_" + new Random().Next(100,999) 
                 };
                 _db.Users.Add(mockUser);
                 await _db.SaveChangesAsync();
                 return GenerateAuthResponse(mockUser);
             }

             var client = _httpClientFactory.CreateClient();
             
             // 1. Get Access Token
             var tokenReq = new FormUrlEncodedContent(new[]
             {
                 new KeyValuePair<string, string>("client_id", clientId),
                 new KeyValuePair<string, string>("client_secret", clientSecret),
                 new KeyValuePair<string, string>("code", code)
             });

             client.DefaultRequestHeaders.Accept.Add(new System.Net.Http.Headers.MediaTypeWithQualityHeaderValue("application/json"));
             var tokenRes = await client.PostAsync("https://github.com/login/oauth/access_token", tokenReq);
             
             if (!tokenRes.IsSuccessStatusCode)
                 return new { error = "Failed to authenticate with GitHub." };

             var tokenData = await tokenRes.Content.ReadFromJsonAsync<GitHubTokenResponse>();
             if (string.IsNullOrEmpty(tokenData?.access_token))
                 return new { error = "Invalid GitHub authorization code." };

             // 2. Fetch User Profile
             var userReq = new HttpRequestMessage(HttpMethod.Get, "https://api.github.com/user");
             userReq.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", tokenData.access_token);
             userReq.Headers.UserAgent.ParseAdd("CodeForge-App");

             var userRes = await client.SendAsync(userReq);
             if (!userRes.IsSuccessStatusCode)
                 return new { error = "Failed to fetch GitHub user profile." };

             var gitHubUser = await userRes.Content.ReadFromJsonAsync<GitHubUser>();
             if (gitHubUser == null)
                 return new { error = "Invalid user data from GitHub." };

             // 3. Find or Create User in DB
             var dbUser = await _db.Users.FirstOrDefaultAsync(u => u.GitHubId == gitHubUser.id.ToString());
             
             if (dbUser == null)
             {
                 dbUser = new User
                 {
                     GitHubId = gitHubUser.id.ToString(),
                     Username = gitHubUser.login,
                     Email = gitHubUser.email ?? $"{gitHubUser.login}@github.placeholder.com"
                 };
                 _db.Users.Add(dbUser);
                 await _db.SaveChangesAsync();
             }

             return GenerateAuthResponse(dbUser);
        }

        private object GenerateAuthResponse(User user)
        {
            var tokenHandler = new JwtSecurityTokenHandler();
            var key = Encoding.UTF8.GetBytes(_jwtKey);
            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(new[]
                {
                    new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                    new Claim(ClaimTypes.Name, user.Username),
                    new Claim(ClaimTypes.Email, user.Email ?? string.Empty)
                }),
                Expires = DateTime.UtcNow.AddDays(7),
                SigningCredentials = new SigningCredentials(new SymmetricSecurityKey(key), SecurityAlgorithms.HmacSha256Signature)
            };
            var token = tokenHandler.CreateToken(tokenDescriptor);
            
            return new { 
                token = tokenHandler.WriteToken(token), 
                user = new { id = user.Id, username = user.Username, email = user.Email } 
            };
        }
    }
}
