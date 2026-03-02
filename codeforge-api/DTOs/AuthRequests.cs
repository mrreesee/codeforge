namespace CodeForge.Api.DTOs
{
    public class RegisterRequest
    {
        public string Username { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }

    public class LoginRequest
    {
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }

    public class GitHubAuthRequest
    {
        public string Code { get; set; } = string.Empty;
    }

    public class GitHubTokenResponse
    {
        public string access_token { get; set; } = string.Empty;
        public string token_type { get; set; } = string.Empty;
        public string scope { get; set; } = string.Empty;
    }

    public class GitHubUser
    {
        public long id { get; set; }
        public string login { get; set; } = string.Empty;
        public string? email { get; set; }
    }
}
