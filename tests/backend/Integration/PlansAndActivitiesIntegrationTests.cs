using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using FitTrack.Application.Activities.Models;
using FitTrack.Application.Auth.Models;
using FitTrack.Application.Exercises.Models;
using FitTrack.Application.Plans.Models;
using FitTrack.Application.Programs.Models;
using FitTrack.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace FitTrack.Tests.Integration;

public sealed class PlansAndActivitiesIntegrationTests
{
    [Fact]
    public async Task PlansAndActivitiesEndpoints_WithoutBearerToken_Return401_T07()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();
        using var client = factory.CreateClient();

        var randomId = Guid.NewGuid();

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/plans")).StatusCode);
        Assert.Equal(
            HttpStatusCode.Unauthorized,
            (await client.PostAsJsonAsync("/api/plans", new CreatePlanRequest(randomId, new DateOnly(2026, 12, 28)))).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsync($"/api/plans/{randomId}/cancel", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/activities")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync($"/api/activities/{randomId}")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.DeleteAsync($"/api/activities/{randomId}")).StatusCode);
    }

    [Fact]
    public async Task PlannedActivityFlow_PreventsDoubleCompletion_ReopensOnDelete_AndEnforcesCancelRules_T04_T09_T10()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();

        await SeedLibraryAsync(factory);

        using var client = factory.CreateClient();
        await RegisterAndAuthenticateAsync(client, "plan.akis@fittrack.test", "Sporcu Plan");

        var exercises = await client.GetFromJsonAsync<List<ExerciseDto>>("/api/exercises");
        Assert.NotNull(exercises);
        var squat = Assert.Single(exercises, e => e.Name == "Squat");
        var plank = Assert.Single(exercises, e => e.Name == "Plank");

        var programResponse = await client.PostAsJsonAsync(
            "/api/programs",
            new CreateProgramRequest("Alt Gövde", [squat.Id, plank.Id]));
        Assert.Equal(HttpStatusCode.Created, programResponse.StatusCode);
        var program = await programResponse.Content.ReadFromJsonAsync<ProgramDetailDto>();
        Assert.NotNull(program);

        var today = DateOnly.FromDateTime(factory.TimeProvider.GetUtcNow().UtcDateTime);

        var planResponse = await client.PostAsJsonAsync(
            "/api/plans",
            new CreatePlanRequest(program.Id, today));
        Assert.Equal(HttpStatusCode.Created, planResponse.StatusCode);
        var plan = await planResponse.Content.ReadFromJsonAsync<PlanDto>();
        Assert.NotNull(plan);
        Assert.Equal("Planned", plan.Status);
        Assert.Equal("Alt Gövde", plan.ProgramName);

        var firstActivityResponse = await client.PostAsJsonAsync(
            "/api/activities",
            new CreateActivityRequest(
                plan.Id,
                today,
                "Alt Gövde Antrenmanı",
                "İyi geçti",
                [
                    new ActivityItemRequest(squat.Id, 3, 10),
                    new ActivityItemRequest(plank.Id, null, null)
                ]));
        Assert.Equal(HttpStatusCode.Created, firstActivityResponse.StatusCode);

        var createdActivity = await firstActivityResponse.Content.ReadFromJsonAsync<ActivityDto>();
        Assert.NotNull(createdActivity);
        Assert.Equal(plan.Id, createdActivity.PlanId);
        Assert.Equal(2, createdActivity.Items.Count);
        Assert.Equal("Squat", createdActivity.Items[0].ExerciseNameSnapshot);
        Assert.Equal("Kuvvet", createdActivity.Items[0].CategorySnapshot);
        Assert.Equal(3, createdActivity.Items[0].Sets);
        Assert.Equal(10, createdActivity.Items[0].Repetitions);
        Assert.Null(createdActivity.Items[1].Sets);
        Assert.Null(createdActivity.Items[1].Repetitions);

        var plansAfterCompletion = await client.GetFromJsonAsync<List<PlanDto>>("/api/plans");
        Assert.NotNull(plansAfterCompletion);
        Assert.Equal("Completed", Assert.Single(plansAfterCompletion).Status);

        var duplicateResponse = await client.PostAsJsonAsync(
            "/api/activities",
            new CreateActivityRequest(
                plan.Id,
                today,
                "İkinci Deneme",
                null,
                [new ActivityItemRequest(squat.Id, 3, 8)]));
        Assert.Equal(HttpStatusCode.Conflict, duplicateResponse.StatusCode);
        Assert.Equal("application/problem+json", duplicateResponse.Content.Headers.ContentType?.MediaType);

        using (var doc = JsonDocument.Parse(await duplicateResponse.Content.ReadAsStringAsync()))
        {
            Assert.Equal(409, doc.RootElement.GetProperty("status").GetInt32());
            Assert.Equal("conflict", doc.RootElement.GetProperty("errorCode").GetString());
        }

        using (var verifyScope = factory.Services.CreateScope())
        {
            var dbContext = verifyScope.ServiceProvider.GetRequiredService<FitTrackDbContext>();
            var countForPlan = await dbContext.Activities.CountAsync(a => a.PlanId == plan.Id);
            Assert.Equal(1, countForPlan);
        }

        var cancelCompletedResponse = await client.PostAsync($"/api/plans/{plan.Id}/cancel", null);
        Assert.Equal(HttpStatusCode.Conflict, cancelCompletedResponse.StatusCode);

        var deleteActivityResponse = await client.DeleteAsync($"/api/activities/{createdActivity.Id}");
        Assert.Equal(HttpStatusCode.NoContent, deleteActivityResponse.StatusCode);

        var plansAfterDelete = await client.GetFromJsonAsync<List<PlanDto>>("/api/plans");
        Assert.NotNull(plansAfterDelete);
        Assert.Equal("Planned", Assert.Single(plansAfterDelete).Status);

        var cancelReopenedResponse = await client.PostAsync($"/api/plans/{plan.Id}/cancel", null);
        Assert.Equal(HttpStatusCode.OK, cancelReopenedResponse.StatusCode);
        var cancelledPlan = await cancelReopenedResponse.Content.ReadFromJsonAsync<PlanDto>();
        Assert.NotNull(cancelledPlan);
        Assert.Equal("Cancelled", cancelledPlan.Status);

        var completeCancelledResponse = await client.PostAsJsonAsync(
            "/api/activities",
            new CreateActivityRequest(
                plan.Id,
                today,
                "İptal Plan Denemesi",
                null,
                [new ActivityItemRequest(squat.Id, 3, 10)]));
        Assert.Equal(HttpStatusCode.Conflict, completeCancelledResponse.StatusCode);
    }

    [Fact]
    public async Task Activities_ValidateFutureDate_SupportDateRangeHistory_AndIsolateOwnership_T03_T12()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();

        await SeedLibraryAsync(factory);

        using var clientA = factory.CreateClient();
        await RegisterAndAuthenticateAsync(clientA, "gecmis.a@fittrack.test", "Sporcu A");

        using var clientB = factory.CreateClient();
        await RegisterAndAuthenticateAsync(clientB, "gecmis.b@fittrack.test", "Sporcu B");

        var exercises = await clientA.GetFromJsonAsync<List<ExerciseDto>>("/api/exercises");
        Assert.NotNull(exercises);
        var squat = Assert.Single(exercises, e => e.Name == "Squat");
        var plank = Assert.Single(exercises, e => e.Name == "Plank");

        var today = DateOnly.FromDateTime(factory.TimeProvider.GetUtcNow().UtcDateTime);

        var futureActivityResponse = await clientA.PostAsJsonAsync(
            "/api/activities",
            new CreateActivityRequest(
                null,
                today.AddDays(1),
                "Yarınki Aktivite",
                null,
                [new ActivityItemRequest(squat.Id, 3, 10)]));
        Assert.Equal(HttpStatusCode.BadRequest, futureActivityResponse.StatusCode);

        var day1 = today.AddDays(-5);
        var day2 = today.AddDays(-2);
        var day3 = today;

        var create1 = await clientA.PostAsJsonAsync(
            "/api/activities",
            new CreateActivityRequest(null, day1, "Eski Koşu", null, [new ActivityItemRequest(squat.Id, 2, 10)]));
        var create2 = await clientA.PostAsJsonAsync(
            "/api/activities",
            new CreateActivityRequest(null, day2, "Orta Gün", "Not 2", [new ActivityItemRequest(plank.Id, 3, null)]));
        var create3 = await clientA.PostAsJsonAsync(
            "/api/activities",
            new CreateActivityRequest(null, day3, "Bugünkü Çalışma", null, [new ActivityItemRequest(squat.Id, 4, 8)]));
        var createB = await clientB.PostAsJsonAsync(
            "/api/activities",
            new CreateActivityRequest(null, day2, "Sporcu B Kaydı", null, [new ActivityItemRequest(squat.Id, 3, 10)]));

        Assert.Equal(HttpStatusCode.Created, create1.StatusCode);
        Assert.Equal(HttpStatusCode.Created, create2.StatusCode);
        Assert.Equal(HttpStatusCode.Created, create3.StatusCode);
        Assert.Equal(HttpStatusCode.Created, createB.StatusCode);

        var activity2 = await create2.Content.ReadFromJsonAsync<ActivityDto>();
        Assert.NotNull(activity2);

        var filtered = await clientA.GetFromJsonAsync<List<ActivityDto>>(
            $"/api/activities?from={day2:yyyy-MM-dd}&to={day3:yyyy-MM-dd}");
        Assert.NotNull(filtered);
        Assert.Equal(2, filtered.Count);
        Assert.DoesNotContain(filtered, item => item.TitleSnapshot == "Sporcu B Kaydı");
        Assert.DoesNotContain(filtered, item => item.TitleSnapshot == "Eski Koşu");

        var invalidRange = await clientA.GetAsync(
            $"/api/activities?from={day3:yyyy-MM-dd}&to={day1:yyyy-MM-dd}");
        Assert.Equal(HttpStatusCode.BadRequest, invalidRange.StatusCode);

        var updateResponse = await clientA.PutAsJsonAsync(
            $"/api/activities/{activity2.Id}",
            new UpdateActivityRequest(
                day2,
                "Güncellenmiş Orta Gün",
                "Yeni not",
                [new ActivityItemRequest(squat.Id, 5, 5)]));
        Assert.Equal(HttpStatusCode.OK, updateResponse.StatusCode);
        var updated = await updateResponse.Content.ReadFromJsonAsync<ActivityDto>();
        Assert.NotNull(updated);
        Assert.Equal("Güncellenmiş Orta Gün", updated.TitleSnapshot);
        Assert.Equal("Yeni not", updated.Notes);
        Assert.Equal("Squat", Assert.Single(updated.Items).ExerciseNameSnapshot);

        Assert.Equal(HttpStatusCode.NotFound, (await clientB.GetAsync($"/api/activities/{activity2.Id}")).StatusCode);
        Assert.Equal(
            HttpStatusCode.NotFound,
            (await clientB.PutAsJsonAsync(
                $"/api/activities/{activity2.Id}",
                new UpdateActivityRequest(day2, "Yetkisiz", null, [new ActivityItemRequest(squat.Id, 1, 1)]))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await clientB.DeleteAsync($"/api/activities/{activity2.Id}")).StatusCode);

        var stillIntact = await clientA.GetFromJsonAsync<ActivityDto>($"/api/activities/{activity2.Id}");
        Assert.NotNull(stillIntact);
        Assert.Equal("Güncellenmiş Orta Gün", stillIntact.TitleSnapshot);
    }

    private static async Task SeedLibraryAsync(TestDatabaseWebApplicationFactory factory)
    {
        using var scope = factory.Services.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<FitTrackDbContext>();
        await ExerciseLibrarySeeder.SeedAsync(dbContext);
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
