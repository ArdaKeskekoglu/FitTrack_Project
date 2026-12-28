using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Logging;

namespace FitTrack.Infrastructure.Persistence;

public sealed class DatabaseHealthCheck : IHealthCheck
{
    private readonly FitTrackDbContext _dbContext;
    private readonly ILogger<DatabaseHealthCheck> _logger;

    public DatabaseHealthCheck(
        FitTrackDbContext dbContext,
        ILogger<DatabaseHealthCheck> logger)
    {
        _dbContext = dbContext;
        _logger = logger;
    }

    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var canConnect = await _dbContext.Database.CanConnectAsync(cancellationToken);
            if (canConnect)
            {
                return HealthCheckResult.Healthy("Veritabanı bağlantısı sağlıklı.");
            }

            _logger.LogWarning("Veritabanı sağlık kontrolü başarısız: bağlantı kurulamadı.");
            return HealthCheckResult.Unhealthy("Veritabanı bağlantısı kurulamadı.");
        }
        catch (Exception exception)
        {
            _logger.LogError(exception, "Veritabanı sağlık kontrolü sırasında hata oluştu.");
            return HealthCheckResult.Unhealthy("Veritabanı erişilemiyor.");
        }
    }
}
