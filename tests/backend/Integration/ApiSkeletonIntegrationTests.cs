using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using FitTrack.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace FitTrack.Tests.Integration;

public sealed class ApiSkeletonIntegrationTests : IClassFixture<TestDatabaseWebApplicationFactory>
{
    private readonly WebApplicationFactory<Program> _factory;

    public ApiSkeletonIntegrationTests(TestDatabaseWebApplicationFactory factory)
    {
        _factory = factory.WithWebHostBuilder(builder =>
        {
            builder.ConfigureServices(services =>
            {
                services.AddControllers()
                    .AddApplicationPart(typeof(TestErrorsController).Assembly);
            });
        });
    }

    [Fact]
    public async Task GetHealth_WhenHealthy_Returns200OkWithHealthyStatus()
    {
        using var client = _factory.CreateClient();

        var response = await client.GetAsync("/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal("Healthy", document.RootElement.GetProperty("status").GetString());

        var checks = document.RootElement.GetProperty("checks").EnumerateArray().ToList();
        Assert.Contains(checks, check =>
            check.GetProperty("name").GetString() == "database"
            && check.GetProperty("status").GetString() == "Healthy");
    }

    [Fact]
    public async Task GetHealth_WhenDatabaseIsUnreachable_Returns503ServiceUnavailableWithoutLeakingSecrets()
    {
        const string unreachableConnection =
            "Host=127.0.0.1;Port=1;Database=fittrack;Username=invalid_user;Password=SUPER_SECRET_DB_PASS;Timeout=1";

        await using var brokenDbFactory = _factory.WithWebHostBuilder(builder =>
        {
            builder.ConfigureServices(services =>
            {
                services.RemoveAll<DbContextOptions<FitTrackDbContext>>();
                services.RemoveAll<IDbContextOptionsConfiguration<FitTrackDbContext>>();

                services.AddDbContext<FitTrackDbContext>(options =>
                    options.UseNpgsql(unreachableConnection));
            });
        });

        using var client = brokenDbFactory.CreateClient();
        var response = await client.GetAsync("/health");
        var body = await response.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.DoesNotContain("SUPER_SECRET_DB_PASS", body, StringComparison.OrdinalIgnoreCase);

        using var document = JsonDocument.Parse(body);
        Assert.Equal("Unhealthy", document.RootElement.GetProperty("status").GetString());

        var checks = document.RootElement.GetProperty("checks").EnumerateArray().ToList();
        Assert.Contains(checks, check =>
            check.GetProperty("name").GetString() == "database"
            && check.GetProperty("status").GetString() == "Unhealthy");
    }

    [Fact]
    public async Task GetHealth_WhenCheckIsUnhealthy_Returns503ServiceUnavailable()
    {
        await using var unhealthyFactory = _factory.WithWebHostBuilder(builder =>
        {
            builder.ConfigureServices(services =>
            {
                services.AddHealthChecks()
                    .AddCheck("custom-dependency", () => HealthCheckResult.Unhealthy("Dependency unreachable"));
            });
        });

        using var client = unhealthyFactory.CreateClient();
        var response = await client.GetAsync("/health");

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);

        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal("Unhealthy", document.RootElement.GetProperty("status").GetString());
    }

    [Fact]
    public async Task UnknownApiRoute_Returns404ProblemDetails()
    {
        using var client = _factory.CreateClient();

        var response = await client.GetAsync("/api/non-existent-endpoint");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);

        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal(404, document.RootElement.GetProperty("status").GetInt32());
        Assert.True(document.RootElement.TryGetProperty("traceId", out _));
    }

    [Theory]
    [InlineData("/api/_test-errors/validation", HttpStatusCode.BadRequest, "validation_error")]
    [InlineData("/api/_test-errors/unauthorized", HttpStatusCode.Unauthorized, "unauthorized")]
    [InlineData("/api/_test-errors/not-found", HttpStatusCode.NotFound, "not_found")]
    [InlineData("/api/_test-errors/conflict", HttpStatusCode.Conflict, "conflict")]
    public async Task DomainExceptions_AreMappedToExpectedProblemDetails(
        string path,
        HttpStatusCode expectedStatus,
        string expectedErrorCode)
    {
        using var client = _factory.CreateClient();

        var response = await client.GetAsync(path);

        Assert.Equal(expectedStatus, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);

        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal((int)expectedStatus, document.RootElement.GetProperty("status").GetInt32());
        Assert.Equal(expectedErrorCode, document.RootElement.GetProperty("errorCode").GetString());
        Assert.False(string.IsNullOrWhiteSpace(document.RootElement.GetProperty("traceId").GetString()));
    }

    [Fact]
    public async Task UnhandledException_Returns500ProblemDetailsWithoutLeakingSensitiveDetails()
    {
        using var client = _factory.CreateClient();

        var response = await client.GetAsync("/api/_test-errors/unhandled");
        var body = await response.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        Assert.DoesNotContain("SUPER_SECRET_DO_NOT_LEAK", body, StringComparison.OrdinalIgnoreCase);

        using var document = JsonDocument.Parse(body);
        Assert.Equal(500, document.RootElement.GetProperty("status").GetInt32());
        Assert.Equal("internal_error", document.RootElement.GetProperty("errorCode").GetString());
    }

    [Fact]
    public async Task ModelStateValidationFailure_Returns400ValidationProblemDetails()
    {
        using var client = _factory.CreateClient();

        var response = await client.PostAsJsonAsync("/api/_test-errors/model-validation", new { name = "" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);

        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal(400, document.RootElement.GetProperty("status").GetInt32());
        Assert.Equal("validation_error", document.RootElement.GetProperty("errorCode").GetString());
        Assert.True(document.RootElement.TryGetProperty("errors", out _));
    }
}
