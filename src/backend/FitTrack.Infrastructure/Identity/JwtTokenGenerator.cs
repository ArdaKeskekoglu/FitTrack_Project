using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace FitTrack.Infrastructure.Identity;

public interface IJwtTokenGenerator
{
    (string AccessToken, DateTimeOffset ExpiresAtUtc) GenerateToken(ApplicationUser user);
}

public sealed class JwtTokenGenerator : IJwtTokenGenerator
{
    private readonly JwtOptions _options;
    private readonly IJwtSigningKeyProvider _signingKeyProvider;
    private readonly TimeProvider _timeProvider;

    public JwtTokenGenerator(
        IOptions<JwtOptions> options,
        IJwtSigningKeyProvider signingKeyProvider,
        TimeProvider timeProvider)
    {
        _options = options.Value;
        _signingKeyProvider = signingKeyProvider;
        _timeProvider = timeProvider;
    }

    public (string AccessToken, DateTimeOffset ExpiresAtUtc) GenerateToken(ApplicationUser user)
    {
        ArgumentNullException.ThrowIfNull(user);

        var now = _timeProvider.GetUtcNow();
        var lifetimeMinutes = _options.AccessTokenMinutes > 0 ? _options.AccessTokenMinutes : 30;
        var expiresAt = now.AddMinutes(lifetimeMinutes);

        var userId = user.Id.ToString();
        Claim[] claims =
        [
            new(JwtRegisteredClaimNames.Sub, userId),
            new(ClaimTypes.NameIdentifier, userId),
            new(JwtRegisteredClaimNames.Email, user.Email ?? string.Empty),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        ];

        var credentials = new SigningCredentials(
            _signingKeyProvider.GetSigningKey(),
            SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: _options.Issuer,
            audience: _options.Audience,
            claims: claims,
            notBefore: now.UtcDateTime,
            expires: expiresAt.UtcDateTime,
            signingCredentials: credentials);

        return (new JwtSecurityTokenHandler().WriteToken(token), expiresAt);
    }
}
