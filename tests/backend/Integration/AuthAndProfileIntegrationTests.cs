using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using FitTrack.Application.Auth.Models;
using FitTrack.Infrastructure.Identity;
using FitTrack.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace FitTrack.Tests.Integration;

public sealed class AuthAndProfileIntegrationTests
{
    [Fact]
    public async Task RegisterAndLogin_HashesPasswordWithIdentityAndReturnsValidJwt_T06()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();
        using var client = factory.CreateClient();

        const string rawPassword = "Antrenman2026";
        var registerResponse = await client.PostAsJsonAsync(
            "/api/auth/register",
            new RegisterRequest("  Sporcu1@FitTrack.Test ", rawPassword, "  Sporcu Bir  "));

        Assert.Equal(HttpStatusCode.Created, registerResponse.StatusCode);

        var registered = await registerResponse.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(registered);
        Assert.False(string.IsNullOrWhiteSpace(registered.AccessToken));
        Assert.Equal("sporcu1@fittrack.test", registered.User.Email);
        Assert.Equal("Sporcu Bir", registered.User.DisplayName);
        Assert.NotEqual(Guid.Empty, registered.User.Id);

        using (var scope = factory.Services.CreateScope())
        {
            var dbContext = scope.ServiceProvider.GetRequiredService<FitTrackDbContext>();
            var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<ApplicationUser>>();

            var persistedUser = await dbContext.Users.SingleAsync(u => u.Id == registered.User.Id);
            Assert.NotNull(persistedUser.PasswordHash);
            Assert.NotEqual(rawPassword, persistedUser.PasswordHash);
            Assert.DoesNotContain(rawPassword, persistedUser.PasswordHash, StringComparison.Ordinal);

            var verification = hasher.VerifyHashedPassword(persistedUser, persistedUser.PasswordHash, rawPassword);
            Assert.NotEqual(PasswordVerificationResult.Failed, verification);
        }

        var loginResponse = await client.PostAsJsonAsync(
            "/api/auth/login",
            new LoginRequest("SPORCU1@FITTRACK.TEST", rawPassword));

        Assert.Equal(HttpStatusCode.OK, loginResponse.StatusCode);

        var loggedIn = await loginResponse.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(loggedIn);
        Assert.Equal(registered.User.Id, loggedIn.User.Id);
        Assert.False(string.IsNullOrWhiteSpace(loggedIn.AccessToken));
    }

    [Fact]
    public async Task Register_WithDuplicateEmail_Returns409ConflictProblemDetails_T06()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();
        using var client = factory.CreateClient();

        var first = await client.PostAsJsonAsync(
            "/api/auth/register",
            new RegisterRequest("tekrar@fittrack.test", "Antrenman2026", "İlk Kayıt"));
        Assert.Equal(HttpStatusCode.Created, first.StatusCode);

        var duplicate = await client.PostAsJsonAsync(
            "/api/auth/register",
            new RegisterRequest("TEKRAR@fittrack.test", "BaskaParola2026", "İkinci Kayıt"));

        Assert.Equal(HttpStatusCode.Conflict, duplicate.StatusCode);
        Assert.Equal("application/problem+json", duplicate.Content.Headers.ContentType?.MediaType);

        using var doc = JsonDocument.Parse(await duplicate.Content.ReadAsStringAsync());
        Assert.Equal(409, doc.RootElement.GetProperty("status").GetInt32());
        Assert.Equal("conflict", doc.RootElement.GetProperty("errorCode").GetString());
    }

    [Fact]
    public async Task Login_WithWrongPasswordOrUnknownEmail_Returns401ProblemDetailsWithoutUserEnumeration()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();
        using var client = factory.CreateClient();

        await client.PostAsJsonAsync(
            "/api/auth/register",
            new RegisterRequest("mevcut@fittrack.test", "DogruParola1", "Mevcut Sporcu"));

        var wrongPassword = await client.PostAsJsonAsync(
            "/api/auth/login",
            new LoginRequest("mevcut@fittrack.test", "YanlisParola9"));

        var unknownEmail = await client.PostAsJsonAsync(
            "/api/auth/login",
            new LoginRequest("olmayan@fittrack.test", "YanlisParola9"));

        Assert.Equal(HttpStatusCode.Unauthorized, wrongPassword.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, unknownEmail.StatusCode);

        using var wrongPassDoc = JsonDocument.Parse(await wrongPassword.Content.ReadAsStringAsync());
        using var unknownDoc = JsonDocument.Parse(await unknownEmail.Content.ReadAsStringAsync());

        Assert.Equal("unauthorized", wrongPassDoc.RootElement.GetProperty("errorCode").GetString());
        Assert.Equal(
            wrongPassDoc.RootElement.GetProperty("detail").GetString(),
            unknownDoc.RootElement.GetProperty("detail").GetString());
    }

    [Fact]
    public async Task Register_WithInvalidFields_Returns400ValidationProblemDetails()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();
        using var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/auth/register",
            new RegisterRequest("hatali-eposta", "123", "   "));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);

        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var errors = doc.RootElement.GetProperty("errors");
        Assert.True(errors.TryGetProperty("email", out _));
        Assert.True(errors.TryGetProperty("password", out _));
        Assert.True(errors.TryGetProperty("displayName", out _));
    }

    [Fact]
    public async Task ProtectedProfileEndpoints_WithoutTokenOrWithTamperedOrExpiredToken_Return401ProblemDetails_T07()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();
        using var client = factory.CreateClient();

        var unauthenticatedGet = await client.GetAsync("/api/me");
        var unauthenticatedPatch = await client.PatchAsJsonAsync("/api/me", new UpdateProfileRequest("Yeni Ad"));

        Assert.Equal(HttpStatusCode.Unauthorized, unauthenticatedGet.StatusCode);
        Assert.Equal("application/problem+json", unauthenticatedGet.Content.Headers.ContentType?.MediaType);
        Assert.Equal(HttpStatusCode.Unauthorized, unauthenticatedPatch.StatusCode);

        var registerResponse = await client.PostAsJsonAsync(
            "/api/auth/register",
            new RegisterRequest("sureli@fittrack.test", "Antrenman2026", "Süreli Kullanıcı"));
        var auth = await registerResponse.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(auth);

        var tamperedToken = auth.AccessToken[..^4] + "XXXX";
        using var tamperedRequest = new HttpRequestMessage(HttpMethod.Get, "/api/me");
        tamperedRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", tamperedToken);
        var tamperedResponse = await client.SendAsync(tamperedRequest);
        Assert.Equal(HttpStatusCode.Unauthorized, tamperedResponse.StatusCode);

        factory.TimeProvider.Advance(TimeSpan.FromMinutes(31));

        using var expiredRequest = new HttpRequestMessage(HttpMethod.Get, "/api/me");
        expiredRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
        var expiredResponse = await client.SendAsync(expiredRequest);
        Assert.Equal(HttpStatusCode.Unauthorized, expiredResponse.StatusCode);

        using var expiredDoc = JsonDocument.Parse(await expiredResponse.Content.ReadAsStringAsync());
        Assert.Equal(401, expiredDoc.RootElement.GetProperty("status").GetInt32());
        Assert.Equal("unauthorized", expiredDoc.RootElement.GetProperty("errorCode").GetString());
    }

    [Fact]
    public async Task GetAndPatchMe_UsesTokenIdentityOnlyAndIsolatesUsers()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();
        using var clientA = factory.CreateClient();
        using var clientB = factory.CreateClient();

        var regA = await (await clientA.PostAsJsonAsync(
                "/api/auth/register",
                new RegisterRequest("sporcu.a@fittrack.test", "Antrenman2026", "Sporcu A")))
            .Content.ReadFromJsonAsync<AuthResponse>();

        var regB = await (await clientB.PostAsJsonAsync(
                "/api/auth/register",
                new RegisterRequest("sporcu.b@fittrack.test", "Antrenman2026", "Sporcu B")))
            .Content.ReadFromJsonAsync<AuthResponse>();

        Assert.NotNull(regA);
        Assert.NotNull(regB);

        clientA.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", regA.AccessToken);
        clientB.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", regB.AccessToken);

        var spoofedBody = JsonSerializer.Serialize(new
        {
            userId = regB.User.Id,
            id = regB.User.Id,
            displayName = "  Güncel Sporcu A  "
        });

        using var patchContent = new StringContent(spoofedBody, Encoding.UTF8, "application/json");
        var patchResponse = await clientA.PatchAsync("/api/me", patchContent);
        Assert.Equal(HttpStatusCode.OK, patchResponse.StatusCode);

        var updatedA = await patchResponse.Content.ReadFromJsonAsync<UserProfileDto>();
        Assert.NotNull(updatedA);
        Assert.Equal(regA.User.Id, updatedA.Id);
        Assert.Equal("Güncel Sporcu A", updatedA.DisplayName);

        var profileB = await clientB.GetFromJsonAsync<UserProfileDto>("/api/me");
        Assert.NotNull(profileB);
        Assert.Equal(regB.User.Id, profileB.Id);
        Assert.Equal("Sporcu B", profileB.DisplayName);

        var invalidPatch = await clientA.PatchAsJsonAsync("/api/me", new UpdateProfileRequest("   "));
        Assert.Equal(HttpStatusCode.BadRequest, invalidPatch.StatusCode);
    }
}
