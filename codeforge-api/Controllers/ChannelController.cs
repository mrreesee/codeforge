using CodeForge.Api.DTOs;
using CodeForge.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CodeForge.Api.Controllers
{
    [ApiController]
    [Route("api/v1/servers/{serverId:guid}/channels")]
    [Authorize]
    public class ChannelController : ControllerBase
    {
        private readonly IChannelService _channelService;

        public ChannelController(IChannelService channelService)
        {
            _channelService = channelService;
        }

        [HttpGet]
        public async Task<IActionResult> GetChannels(Guid serverId)
        {
            var channels = await _channelService.GetChannelsByServerIdAsync(serverId);
            return Ok(channels);
        }

        [HttpPost]
        public async Task<IActionResult> CreateChannel(Guid serverId, [FromBody] CreateChannelRequest req)
        {
            var channel = await _channelService.CreateChannelAsync(serverId, req);
            return Created($"/api/v1/channels/{channel.Id}", channel);
        }
    }
}
