using CodeForge.Api.Data;
using CodeForge.Api.DTOs;
using CodeForge.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace CodeForge.Api.Services
{
    public interface IChannelService
    {
        Task<List<Channel>> GetChannelsByServerIdAsync(Guid serverId);
        Task<Channel> CreateChannelAsync(Guid serverId, CreateChannelRequest req);
    }

    public class ChannelService : IChannelService
    {
        private readonly CodeForgeDbContext _db;

        public ChannelService(CodeForgeDbContext db)
        {
            _db = db;
        }

        public async Task<List<Channel>> GetChannelsByServerIdAsync(Guid serverId)
        {
            return await _db.Channels.Where(c => c.ServerId == serverId).ToListAsync();
        }

        public async Task<Channel> CreateChannelAsync(Guid serverId, CreateChannelRequest req)
        {
            var channel = new Channel 
            { 
                ServerId = serverId,
                Name = string.IsNullOrEmpty(req.Name) ? "yeni-kanal" : req.Name,
                Type = string.IsNullOrEmpty(req.Type) ? "Code" : req.Type,
                IsPrivate = false
            };
            
            _db.Channels.Add(channel);
            await _db.SaveChangesAsync();
            
            return channel;
        }
    }
}
