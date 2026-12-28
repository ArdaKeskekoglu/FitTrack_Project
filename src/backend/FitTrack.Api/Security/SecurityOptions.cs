namespace FitTrack.Api.Security;

public sealed class SecurityOptions
{
    public const string SectionName = "Security";
    public const string AuthRateLimitPolicyName = "auth-endpoints";

    public int AuthPermitLimit { get; set; } = 15;

    public int AuthWindowSeconds { get; set; } = 60;

    public long MaxRequestBodyBytes { get; set; } = 262_144;
}
