using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using FitTrack.Application.Auth.Models;
using Microsoft.Extensions.DependencyInjection;

namespace FitTrack.Tests.Integration;

public sealed class SecurityHardeningIntegrationTests
{
    [Fact]
    public async Task ApiAndHealthResponses_IncludeSecurityHeaders_AndNoStoreCacheDirective()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();
        using var client = factory.CreateClient();

        var healthResponse = await client.GetAsync("/health");
        Assert.Equal(HttpStatusCode.OK, healthResponse.StatusCode);
        AssertHardenedApiHeaders(healthResponse);

        var unauthResponse = await client.GetAsync("/api/me");
        Assert.Equal(HttpStatusCode.Unauthorized, unauthResponse.StatusCode);
        AssertHardenedApiHeaders(unauthResponse);

        var notFoundResponse = await client.GetAsync("/api/olmayan-uc-nokta");
        Assert.Equal(HttpStatusCode.NotFound, notFoundResponse.StatusCode);
        AssertHardenedApiHeaders(notFoundResponse);

        var registerResponse = await client.PostAsJsonAsync(
            "/api/auth/register",
            new RegisterRequest("guvenlik.baslik@fittrack.test", "Antrenman2026", "Güvenlik Sporcu"));
        Assert.Equal(HttpStatusCode.Created, registerResponse.StatusCode);
        AssertHardenedApiHeaders(registerResponse);
    }

    [Fact]
    public async Task AuthEndpoints_EnforceConfiguredRateLimit_Returning429ProblemDetailsWithRetryAfter_WithoutBlockingOtherEndpoints()
    {
        await using var baseFactory = new TestDatabaseWebApplicationFactory();
        await baseFactory.InitializeAsync();

        await using var limitedFactory = baseFactory.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("Security:AuthPermitLimit", "3");
            builder.UseSetting("Security:AuthWindowSeconds", "60");
        });

        using var client = limitedFactory.CreateClient();

        var registerResponse = await client.PostAsJsonAsync(
            "/api/auth/register",
            new RegisterRequest("limit.sporcu@fittrack.test", "Antrenman2026", "Limit Sporcu"));
        Assert.Equal(HttpStatusCode.Created, registerResponse.StatusCode);
        var auth = await registerResponse.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(auth);

        var badLogin1 = await client.PostAsJsonAsync(
            "/api/auth/login",
            new LoginRequest("limit.sporcu@fittrack.test", "YanlisParola1"));
        var badLogin2 = await client.PostAsJsonAsync(
            "/api/auth/login",
            new LoginRequest("limit.sporcu@fittrack.test", "YanlisParola2"));

        Assert.Equal(HttpStatusCode.Unauthorized, badLogin1.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, badLogin2.StatusCode);

        var throttledResponse = await client.PostAsJsonAsync(
            "/api/auth/login",
            new LoginRequest("limit.sporcu@fittrack.test", "Antrenman2026"));

        Assert.Equal(HttpStatusCode.TooManyRequests, throttledResponse.StatusCode);
        Assert.Equal("application/problem+json", throttledResponse.Content.Headers.ContentType?.MediaType);
        Assert.NotNull(throttledResponse.Headers.RetryAfter?.Delta);
        Assert.True(throttledResponse.Headers.RetryAfter!.Delta!.Value.TotalSeconds >= 1);
        AssertHardenedApiHeaders(throttledResponse);

        using (var doc = JsonDocument.Parse(await throttledResponse.Content.ReadAsStringAsync()))
        {
            Assert.Equal(429, doc.RootElement.GetProperty("status").GetInt32());
            Assert.Equal("rate_limit_exceeded", doc.RootElement.GetProperty("errorCode").GetString());
            Assert.False(string.IsNullOrWhiteSpace(doc.RootElement.GetProperty("traceId").GetString()));
        }

        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/health")).StatusCode);

        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/me")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/programs")).StatusCode);
    }

    [Fact]
    public async Task ErrorResponses_NeverExposeConfiguredJwtSecretOrPasswords()
    {
        const string customSecret = "fittrack-super-confidential-test-signing-key-987654321";

        await using var baseFactory = new TestDatabaseWebApplicationFactory();
        await baseFactory.InitializeAsync();

        await using var customFactory = baseFactory.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("Jwt:Secret", customSecret);
            builder.ConfigureServices(services =>
            {
                services.AddControllers()
                    .AddApplicationPart(typeof(TestErrorsController).Assembly);
            });
        });

        using var client = customFactory.CreateClient();

        var unhandledError = await client.GetAsync("/api/_test-errors/unhandled");
        var failedLogin = await client.PostAsJsonAsync(
            "/api/auth/login",
            new LoginRequest("gizli@fittrack.test", "CokGizliParola99"));

        Assert.Equal(HttpStatusCode.InternalServerError, unhandledError.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, failedLogin.StatusCode);
        AssertHardenedApiHeaders(unhandledError);
        AssertHardenedApiHeaders(failedLogin);

        var unhandledBody = await unhandledError.Content.ReadAsStringAsync();
        var failedLoginBody = await failedLogin.Content.ReadAsStringAsync();

        Assert.DoesNotContain(customSecret, unhandledBody, StringComparison.Ordinal);
        Assert.DoesNotContain(customSecret, failedLoginBody, StringComparison.Ordinal);
        Assert.DoesNotContain("CokGizliParola99", failedLoginBody, StringComparison.Ordinal);
    }

    private static void AssertHardenedApiHeaders(HttpResponseMessage response)
    {
        Assert.Equal("nosniff", Assert.Single(response.Headers.GetValues("X-Content-Type-Options")));
        Assert.Equal("DENY", Assert.Single(response.Headers.GetValues("X-Frame-Options")));
        Assert.Equal(
            "strict-origin-when-cross-origin",
            Assert.Single(response.Headers.GetValues("Referrer-Policy")));
        Assert.Equal(
            "camera=(), microphone=(), geolocation=()",
            Assert.Single(response.Headers.GetValues("Permissions-Policy")));
        Assert.True(response.Headers.CacheControl?.NoStore);
    }
}
