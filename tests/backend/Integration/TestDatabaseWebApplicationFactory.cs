using FitTrack.Infrastructure.Persistence;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Npgsql;

namespace FitTrack.Tests.Integration;

public sealed class ControllableTimeProvider : TimeProvider
{
    private DateTimeOffset _utcNow = new(2026, 12, 28, 12, 0, 0, TimeSpan.Zero);

    public override DateTimeOffset GetUtcNow() => _utcNow;

    public void Advance(TimeSpan delta)
    {
        _utcNow = _utcNow.Add(delta);
    }
}

public sealed class TestDatabaseWebApplicationFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private const string EphemeralTestJwtSecret = "ephemeral-integration-test-jwt-secret-key-min-32-bytes";
    private readonly string _isolatedPostgresDatabaseName = $"fittrack_test_{Guid.NewGuid():N}";
    private SqliteConnection? _sqliteConnection;
    private string? _isolatedPostgresConnectionString;

    public ControllableTimeProvider TimeProvider { get; } = new();

    public async Task InitializeAsync()
    {
        using var scope = Services.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<FitTrackDbContext>();
        if (dbContext.Database.IsNpgsql())
        {
            await dbContext.Database.MigrateAsync();
            return;
        }

        await dbContext.Database.EnsureCreatedAsync();
    }

    public new async Task DisposeAsync()
    {
        if (!string.IsNullOrWhiteSpace(_isolatedPostgresConnectionString))
        {
            try
            {
                using var scope = Services.CreateScope();
                var dbContext = scope.ServiceProvider.GetRequiredService<FitTrackDbContext>();
                using var poolConnection = new NpgsqlConnection(_isolatedPostgresConnectionString);
                NpgsqlConnection.ClearPool(poolConnection);
                await dbContext.Database.EnsureDeletedAsync();
            }
            catch (NpgsqlException)
            {
                // Best-effort cleanup of ephemeral per-test PostgreSQL database.
            }
        }

        if (_sqliteConnection is not null)
        {
            await _sqliteConnection.DisposeAsync();
        }

        await base.DisposeAsync();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("Jwt:Secret", EphemeralTestJwtSecret);
        builder.UseSetting("Jwt:AccessTokenMinutes", "30");

        builder.ConfigureServices(services =>
        {
            services.RemoveAll<TimeProvider>();
            services.AddSingleton<TimeProvider>(TimeProvider);

            services.RemoveAll<DbContextOptions<FitTrackDbContext>>();
            services.RemoveAll<IDbContextOptionsConfiguration<FitTrackDbContext>>();

            var externalPostgresTestConnection = Environment.GetEnvironmentVariable("ConnectionStrings__Test");
            if (!string.IsNullOrWhiteSpace(externalPostgresTestConnection))
            {
                var connectionBuilder = new NpgsqlConnectionStringBuilder(externalPostgresTestConnection)
                {
                    Database = _isolatedPostgresDatabaseName
                };

                _isolatedPostgresConnectionString = connectionBuilder.ConnectionString;

                services.AddDbContext<FitTrackDbContext>(options =>
                    options.UseNpgsql(_isolatedPostgresConnectionString));
                return;
            }

            if (_sqliteConnection is null)
            {
                _sqliteConnection = new SqliteConnection("DataSource=:memory:");
                _sqliteConnection.Open();
            }

            services.AddDbContext<FitTrackDbContext>(options =>
                options.UseSqlite(_sqliteConnection));
        });
    }
}
