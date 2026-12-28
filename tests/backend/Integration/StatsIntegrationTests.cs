using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FitTrack.Application.Activities.Models;
using FitTrack.Application.Auth.Models;
using FitTrack.Application.Exercises.Models;
using FitTrack.Application.Stats.Models;
using FitTrack.Infrastructure.Persistence;
using Microsoft.Extensions.DependencyInjection;

namespace FitTrack.Tests.Integration;

public sealed class StatsIntegrationTests
{
    [Fact]
    public async Task GetStats_WithoutBearerToken_Returns401_T07()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();
        using var client = factory.CreateClient();

        var response = await client.GetAsync("/api/stats");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetStats_ReturnsOnlyCurrentUsersFilteredCountsAndCategoryDistribution_T05_T12()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();

        using (var seedScope = factory.Services.CreateScope())
        {
            var dbContext = seedScope.ServiceProvider.GetRequiredService<FitTrackDbContext>();
            await ExerciseLibrarySeeder.SeedAsync(dbContext);
        }

        using var clientA = factory.CreateClient();
        await RegisterAndAuthenticateAsync(clientA, "stats.a@fittrack.test", "Sporcu A");

        using var clientB = factory.CreateClient();
        await RegisterAndAuthenticateAsync(clientB, "stats.b@fittrack.test", "Sporcu B");

        var exercises = await clientA.GetFromJsonAsync<List<ExerciseDto>>("/api/exercises");
        Assert.NotNull(exercises);

        var squat = Assert.Single(exercises, e => e.Name == "Squat");
        var benchPress = Assert.Single(exercises, e => e.Name == "Bench Press");
        var treadmill = Assert.Single(exercises, e => e.Name == "Koşu Bandı");

        var today = DateOnly.FromDateTime(factory.TimeProvider.GetUtcNow().UtcDateTime);
        var earlier = today.AddDays(-10);
        var rangeStart = today.AddDays(-3);

        await clientA.PostAsJsonAsync(
            "/api/activities",
            new CreateActivityRequest(
                null,
                earlier,
                "Aralık Dışı",
                null,
                [new ActivityItemRequest(treadmill.Id, null, null)]));

        await clientA.PostAsJsonAsync(
            "/api/activities",
            new CreateActivityRequest(
                null,
                rangeStart,
                "Kuvvet Günü",
                null,
                [
                    new ActivityItemRequest(squat.Id, 3, 10),
                    new ActivityItemRequest(benchPress.Id, 3, 8)
                ]));

        await clientA.PostAsJsonAsync(
            "/api/activities",
            new CreateActivityRequest(
                null,
                today,
                "Karma Gün",
                null,
                [
                    new ActivityItemRequest(squat.Id, 4, 6),
                    new ActivityItemRequest(treadmill.Id, null, null)
                ]));

        await clientB.PostAsJsonAsync(
            "/api/activities",
            new CreateActivityRequest(
                null,
                today,
                "Sporcu B Aktivitesi",
                null,
                [new ActivityItemRequest(treadmill.Id, null, null)]));

        var stats = await clientA.GetFromJsonAsync<ActivityStatsDto>(
            $"/api/stats?from={rangeStart:yyyy-MM-dd}&to={today:yyyy-MM-dd}");

        Assert.NotNull(stats);
        Assert.Equal(rangeStart, stats.From);
        Assert.Equal(today, stats.To);
        Assert.Equal(2, stats.TotalActivities);
        Assert.Equal(4, stats.TotalExerciseItems);
        Assert.Equal(2, stats.CategoryDistribution.Count);

        var strength = stats.CategoryDistribution[0];
        Assert.Equal("Kuvvet", strength.CategoryName);
        Assert.Equal(3, strength.ExerciseItemCount);
        Assert.Equal(2, strength.ActivityCount);

        var cardio = stats.CategoryDistribution[1];
        Assert.Equal("Kardiyo", cardio.CategoryName);
        Assert.Equal(1, cardio.ExerciseItemCount);
        Assert.Equal(1, cardio.ActivityCount);

        var emptyStats = await clientA.GetFromJsonAsync<ActivityStatsDto>(
            $"/api/stats?from={today.AddDays(-30):yyyy-MM-dd}&to={today.AddDays(-20):yyyy-MM-dd}");
        Assert.NotNull(emptyStats);
        Assert.Equal(0, emptyStats.TotalActivities);
        Assert.Equal(0, emptyStats.TotalExerciseItems);
        Assert.Empty(emptyStats.CategoryDistribution);

        var invalidRangeResponse = await clientA.GetAsync(
            $"/api/stats?from={today:yyyy-MM-dd}&to={rangeStart:yyyy-MM-dd}");
        Assert.Equal(HttpStatusCode.BadRequest, invalidRangeResponse.StatusCode);
    }

    private static async Task<AuthResponse> RegisterAndAuthenticateAsync(
        HttpClient client,
        string email,
        string displayName)
    {
        var response = await client.PostAsJsonAsync(
            "/api/auth/register",
            new RegisterRequest(email, "Antrenman2026", displayName));

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var auth = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(auth);

        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", auth.AccessToken);

        return auth;
    }
}
