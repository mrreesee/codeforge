namespace CodeForge.Api.DTOs
{
    public class CreateChannelRequest
    {
        public string Name { get; set; } = string.Empty;
        public string Type { get; set; } = "Code";
    }
}
