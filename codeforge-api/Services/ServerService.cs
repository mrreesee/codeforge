using CodeForge.Api.Data;
using CodeForge.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace CodeForge.Api.Services
{
    public interface IServerService
    {
        Task<Server> CreateServerAsync(string name, Guid ownerId);
        Task<List<Server>> GetServersByUserIdAsync(Guid userId);
        Task<ServerMember?> JoinServerAsync(Guid serverId, Guid userId);
    }

    public class ServerService : IServerService
    {
        private readonly CodeForgeDbContext _db;

        public ServerService(CodeForgeDbContext db)
        {
            _db = db;
        }

        public async Task<Server> CreateServerAsync(string name, Guid ownerId)
        {
            var server = new Server { Name = name, OwnerId = ownerId };
            _db.Servers.Add(server);
            
            // Add owner as a member
            _db.ServerMembers.Add(new ServerMember
            {
                ServerId = server.Id,
                UserId = ownerId,
                Role = "Owner"
            });

            // Create default channels
            _db.Channels.Add(new Channel
            {
                ServerId = server.Id,
                Name = "general",
                Type = "Text"
            });
            _db.Channels.Add(new Channel
            {
                ServerId = server.Id,
                Name = "Architecture Sync",
                Type = "Voice"
            });
            _db.Channels.Add(new Channel
            {
                ServerId = server.Id,
                Name = "main.ts",
                Type = "Code"
            });

            await _db.SaveChangesAsync();
            return server;
        }

        public async Task<List<Server>> GetServersByUserIdAsync(Guid userId)
        {
            return await _db.ServerMembers
                .Where(sm => sm.UserId == userId)
                .Select(sm => sm.Server!)
                .OrderBy(s => s.CreatedAt)
                .ToListAsync();
        }

        public async Task<ServerMember?> JoinServerAsync(Guid serverId, Guid userId)
        {
            var server = await _db.Servers.FindAsync(serverId);
            if (server == null) return null;

            var existingMember = await _db.ServerMembers
                .FirstOrDefaultAsync(sm => sm.ServerId == serverId && sm.UserId == userId);
            
            if (existingMember != null) return existingMember;

            var newMember = new ServerMember
            {
                ServerId = serverId,
                UserId = userId,
                Role = "Member"
            };

            _db.ServerMembers.Add(newMember);
            await _db.SaveChangesAsync();
            
            return newMember;
        }
    }
}
