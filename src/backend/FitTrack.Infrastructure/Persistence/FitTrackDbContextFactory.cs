using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace FitTrack.Infrastructure.Persistence;

public sealed class FitTrackDbContextFactory : IDesignTimeDbContextFactory<FitTrackDbContext>
{
    private const string DesignTimePlaceholderConnection =
        "Host=localhost;Port=5432;Database=fittrack;Username=fittrack;Password=design_time_only";

    public FitTrackDbContext CreateDbContext(string[] args)
    {
        var connectionString = Environment.GetEnvironmentVariable("ConnectionStrings__Default")
            ?? Environment.GetEnvironmentVariable("ConnectionStrings__Test")
            ?? DesignTimePlaceholderConnection;

        var optionsBuilder = new DbContextOptionsBuilder<FitTrackDbContext>();
        optionsBuilder.UseNpgsql(connectionString);

        return new FitTrackDbContext(optionsBuilder.Options);
    }
}
