using System;
using System.Collections.Generic;

namespace CodeForge.Api.Models
{
    public class User
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Username { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string? PasswordHash { get; set; }
        public string GitHubId { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }

    public class Server
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Name { get; set; } = string.Empty;
        public Guid OwnerId { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public ICollection<Channel>? Channels { get; set; }
        public ICollection<ServerMember>? Members { get; set; }
    }

    public class Channel
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid ServerId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Type { get; set; } = "Text"; // Text, Voice, Code
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        
        // Phase 3 RBAC & Security
        public bool IsPrivate { get; set; } = false;
        public string? PasswordHash { get; set; }
        public Guid? OwnerId { get; set; }

        public Server? Server { get; set; }
        public ICollection<ChatMessage>? Messages { get; set; }
        public CodeDocument? Document { get; set; }
    }

    public class ServerMember
    {
        public Guid ServerId { get; set; }
        public Guid UserId { get; set; }
        public string Role { get; set; } = "Member";
        public Server? Server { get; set; }
    }

    public class ChatMessage
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid ChannelId { get; set; }
        public Guid UserId { get; set; }
        public string Content { get; set; } = string.Empty;
        public bool IsAiGenerated { get; set; } = false;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public Channel? Channel { get; set; }
    }

    public class CodeDocument
    {
        public Guid ChannelId { get; set; }
        public byte[] CrdtBinarySnapshot { get; set; } = Array.Empty<byte>();
        public string Language { get; set; } = "typescript";
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
        public Channel? Channel { get; set; }
    }
}
