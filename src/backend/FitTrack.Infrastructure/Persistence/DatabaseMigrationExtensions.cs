using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace FitTrack.Infrastructure.Persistence;

public static class DatabaseMigrationExtensions
{
    public static async Task ApplyFitTrackMigrationsAsync(
        this IServiceProvider services,
        IConfiguration configuration,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(services);
        ArgumentNullException.ThrowIfNull(configuration);

        var autoMigrate = configuration.GetValue("Database:AutoMigrate", defaultValue: true);
        if (!autoMigrate)
        {
            return;
        }

        using var scope = services.CreateScope();
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>()
            .CreateLogger("FitTrack.DatabaseMigration");

        var dbContext = scope.ServiceProvider.GetRequiredService<FitTrackDbContext>();
        if (!dbContext.Database.IsNpgsql())
        {
            return;
        }

        logger.LogInformation("Bekleyen PostgreSQL EF Core migration işlemleri uygulanıyor...");
        await dbContext.Database.MigrateAsync(cancellationToken);
        logger.LogInformation("PostgreSQL EF Core migration işlemleri tamamlandı.");
    }
}
