namespace FitTrack.Infrastructure.Identity;

public sealed class JwtOptions
{
    public const string SectionName = "Jwt";

    public string Secret { get; set; } = string.Empty;

    public string Issuer { get; set; } = "FitTrack.Api";

    public string Audience { get; set; } = "FitTrack.Client";

    public int AccessTokenMinutes { get; set; } = 30;
}
