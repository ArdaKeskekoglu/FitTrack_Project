using FitTrack.Infrastructure.Persistence;
using Npgsql;

namespace FitTrack.Tests.Unit;

public sealed class PostgreSqlConnectionStringNormalizerTests
{
    [Fact]
    public void Normalize_WithStandardKeyValueConnectionString_ReturnsTrimmedUnchanged()
    {
        const string input = "  Host=db;Port=5432;Database=fittrack;Username=fittrack;Password=secret  ";

        var result = PostgreSqlConnectionStringNormalizer.Normalize(input);

        Assert.Equal("Host=db;Port=5432;Database=fittrack;Username=fittrack;Password=secret", result);
    }

    [Fact]
    public void Normalize_WithPostgresqlUriAndSslMode_ConvertsToNpgsqlConnectionString()
    {
        const string uri = "postgresql://neon_user:p%40ss%3A123@ep-cool-host.eu-central-1.aws.neon.tech/fittrack_db?sslmode=require";

        var normalized = PostgreSqlConnectionStringNormalizer.Normalize(uri);
        Assert.NotNull(normalized);

        var parsed = new NpgsqlConnectionStringBuilder(normalized);
        Assert.Equal("ep-cool-host.eu-central-1.aws.neon.tech", parsed.Host);
        Assert.Equal(5432, parsed.Port);
        Assert.Equal("fittrack_db", parsed.Database);
        Assert.Equal("neon_user", parsed.Username);
        Assert.Equal("p@ss:123", parsed.Password);
        Assert.Equal(SslMode.Require, parsed.SslMode);
    }

    [Fact]
    public void Normalize_WithPostgresSchemeAndCustomPort_PreservesPort()
    {
        const string uri = "postgres://render_user:secret@dpg-12345.frankfurt-postgres.render.com:5433/fittrack?sslmode=prefer";

        var normalized = PostgreSqlConnectionStringNormalizer.Normalize(uri);
        Assert.NotNull(normalized);

        var parsed = new NpgsqlConnectionStringBuilder(normalized);
        Assert.Equal("dpg-12345.frankfurt-postgres.render.com", parsed.Host);
        Assert.Equal(5433, parsed.Port);
        Assert.Equal("fittrack", parsed.Database);
        Assert.Equal("render_user", parsed.Username);
        Assert.Equal("secret", parsed.Password);
        Assert.Equal(SslMode.Prefer, parsed.SslMode);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Normalize_WithNullOrWhitespace_ReturnsNull(string? input)
    {
        Assert.Null(PostgreSqlConnectionStringNormalizer.Normalize(input));
    }
}
