using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.SignalR;
using Microsoft.AspNetCore.Authorization;
using CodeForge.Api.Data;

namespace CodeForge.Api.Hubs
{
    public interface ICollaborationClient
    {
        Task UserJoined(string userId);
        Task UserLeft(string userId);
        Task ReceiveDocumentUpdate(string base64UpdateData);
        Task ReceiveWebrtcSignal(string fromUserId, string signalPayload);
        Task ReceiveChatMessage(string messageId, string userId, string content);
    }

    [Authorize]
    public class CollaborationHub : Hub<ICollaborationClient>
    {
        private readonly CodeForgeDbContext _db;

        public CollaborationHub(CodeForgeDbContext db)
        {
            _db = db;
        }

        public async Task JoinChannel(string channelIdStr, string? password = null)
        {
            try 
            {
                Console.WriteLine($"[SignalR] Request to join: {channelIdStr} from connection: {Context.ConnectionId}");
                if (!Guid.TryParse(channelIdStr, out var channelId)) 
                {
                    Console.WriteLine("[SignalR] Invalid Guid format.");
                    return;
                }
                
                // RBAC / Secure Room Check
                var channel = await _db.Channels.FindAsync(channelId);
                if (channel != null && channel.IsPrivate)
                {
                    if (channel.PasswordHash != password) // Plaintext comparison for MVP mock
                    {
                        Console.WriteLine("[SignalR] Private channel auth failed.");
                        throw new HubException("Invalid password for this private room.");
                    }
                }

                var channelString = channelId.ToString();
                await Groups.AddToGroupAsync(Context.ConnectionId, channelString);
                Console.WriteLine($"[SignalR] Connection {Context.ConnectionId} added to group {channelString}");
                
                // Notification to others in the channel using JWT User Identifier
                await Clients.OthersInGroup(channelString).UserJoined(Context.UserIdentifier ?? Context.ConnectionId);
                Console.WriteLine("[SignalR] JoinChannel success notification sent.");
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[SignalR] JoinChannel Exception: {ex}");
                throw new HubException($"JoinChannel failed internal: {ex.Message}");
            }
        }

        public async Task LeaveChannel(string channelIdStr)
        {
            if (!Guid.TryParse(channelIdStr, out var channelId)) return;
            var channelString = channelId.ToString();
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, channelString);
            await Clients.OthersInGroup(channelString).UserLeft(Context.ConnectionId);
        }

        public async Task BroadcastDocumentUpdate(string channelIdStr, string base64UpdateData)
        {
            if (!Guid.TryParse(channelIdStr, out var channelId)) return;
            var userIdStr = Context.UserIdentifier;
            if (Guid.TryParse(userIdStr, out var userId)) 
            {
                var channel = await _db.Channels.FindAsync(channelId);
                // MVP Role check: Only Owner can broadcast (Read-Only for Guests)
                if (channel != null && channel.OwnerId.HasValue && channel.OwnerId.Value != userId)
                {
                    throw new HubException("Read-only mode. Only the room owner can edit the code.");
                }
            }

            // Broadcasts Yjs base64 encoded deltas to all connected clients except sender
            await Clients.OthersInGroup(channelId.ToString()).ReceiveDocumentUpdate(base64UpdateData);
        }

        public async Task SendWebrtcSignal(string targetUserId, string signalPayload)
        {
            // targetUserId is ConnectionId for the MVP
            await Clients.Client(targetUserId).ReceiveWebrtcSignal(Context.ConnectionId, signalPayload);
        }
        
        public async Task SendChatMessage(string channelIdStr, string content)
        {
            if (!Guid.TryParse(channelIdStr, out var channelId)) return;
            var messageId = Guid.NewGuid().ToString();
            // Store to DB later via injected service
            await Clients.Group(channelId.ToString()).ReceiveChatMessage(messageId, Context.ConnectionId, content);
        }
    }
}
