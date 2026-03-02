using CodeForge.Api.DTOs;
using CodeForge.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace CodeForge.Api.Controllers
{
    [ApiController]
    [Route("api/v1/auth")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;

        public AuthController(IAuthService authService)
        {
            _authService = authService;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterRequest req)
        {
            var result = await _authService.RegisterAsync(req);
            
            if (result != null && result.ToString()!.Contains("error"))
                return BadRequest(result);

            return Ok(result);
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest req)
        {
            var result = await _authService.LoginAsync(req);

            if (result != null && result.ToString()!.Contains("error"))
                return BadRequest(result);

            return Ok(result);
        }

        [HttpPost("mock-github-login")]
        public async Task<IActionResult> MockGitHubLogin()
        {
            // Will be replaced with real OAuth later in Phase 7
            var result = await _authService.GitHubLoginAsync("mock_code");
            return Ok(result);
        }
    }
}
