using Microsoft.EntityFrameworkCore;
using CodeForge.Api.Models;

namespace CodeForge.Api.Data
{
    public class CodeForgeDbContext : DbContext
    {
        public CodeForgeDbContext(DbContextOptions<CodeForgeDbContext> options)
            : base(options)
        {
        }

        public DbSet<User> Users { get; set; } = null!;
        public DbSet<Server> Servers { get; set; } = null!;
        public DbSet<Channel> Channels { get; set; } = null!;
        public DbSet<ServerMember> ServerMembers { get; set; } = null!;
        public DbSet<ChatMessage> ChatMessages { get; set; } = null!;
        public DbSet<CodeDocument> CodeDocuments { get; set; } = null!;

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<ServerMember>()
                .HasKey(sm => new { sm.ServerId, sm.UserId });

            modelBuilder.Entity<CodeDocument>()
                .HasKey(cd => cd.ChannelId);

            modelBuilder.Entity<Channel>()
                .HasOne(c => c.Document)
                .WithOne(d => d.Channel)
                .HasForeignKey<CodeDocument>(d => d.ChannelId);
        }
    }
}
