using CodeForge.Api.DTOs;
using CodeForge.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace CodeForge.Api.Controllers
{
    [ApiController]
    [Route("api/v1/servers")]
    [Authorize]
    public class ServerController : ControllerBase
    {
        private readonly IServerService _serverService;

        public ServerController(IServerService serverService)
        {
            _serverService = serverService;
        }

        [HttpGet("me")]
        public async Task<IActionResult> GetMyServers()
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!Guid.TryParse(userIdStr, out var userId)) return Unauthorized();

            var servers = await _serverService.GetServersByUserIdAsync(userId);
            return Ok(servers);
        }

        [HttpPost]
        public async Task<IActionResult> CreateServer([FromBody] CreateServerRequest req)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!Guid.TryParse(userIdStr, out var userId)) return Unauthorized();

            if (string.IsNullOrWhiteSpace(req.Name)) return BadRequest("Server name is required");

            var server = await _serverService.CreateServerAsync(req.Name, userId);
            return Created($"/api/v1/servers/{server.Id}", server);
        }

        [HttpPost("{serverId:guid}/join")]
        public async Task<IActionResult> JoinServer(Guid serverId)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!Guid.TryParse(userIdStr, out var userId)) return Unauthorized();

            var record = await _serverService.JoinServerAsync(serverId, userId);
            if (record == null) return NotFound("Server not found");

            return Ok(new { message = "Joined successfully", Role = record.Role });
        }
    }
}
