using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace FitTrack.Infrastructure.Identity;

public interface IJwtSigningKeyProvider
{
    SymmetricSecurityKey GetSigningKey();
}

public sealed class JwtSigningKeyProvider : IJwtSigningKeyProvider
{
    private const int MinKeyBytes = 32;
    private readonly SymmetricSecurityKey _signingKey;

    public JwtSigningKeyProvider(
        IOptions<JwtOptions> options,
        IHostEnvironment environment,
        ILogger<JwtSigningKeyProvider> logger)
    {
        var configuredSecret = options.Value.Secret?.Trim() ?? string.Empty;
        var isPlaceholder = configuredSecret.StartsWith("CHANGE_ME", StringComparison.OrdinalIgnoreCase);

        if (!string.IsNullOrEmpty(configuredSecret) && !isPlaceholder)
        {
            var keyBytes = Encoding.UTF8.GetBytes(configuredSecret);
            if (keyBytes.Length < MinKeyBytes)
            {
                throw new InvalidOperationException(
                    "Jwt:Secret yapılandırması en az 32 bayt uzunluğunda olmalıdır.");
            }

            _signingKey = new SymmetricSecurityKey(keyBytes);
            return;
        }

        if (!environment.IsDevelopment() && !environment.IsEnvironment("Testing"))
        {
            throw new InvalidOperationException(
                "Üretim ortamında geçerli ve en az 32 bayt uzunluğunda Jwt:Secret tanımlanmalıdır.");
        }

        logger.LogWarning(
            "Jwt:Secret tanımlanmadı; yalnızca geliştirme/test süreci için geçici bellek içi anahtar üretildi.");
        _signingKey = new SymmetricSecurityKey(RandomNumberGenerator.GetBytes(MinKeyBytes));
    }

    public SymmetricSecurityKey GetSigningKey() => _signingKey;
}
