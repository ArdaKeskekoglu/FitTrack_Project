using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using FitTrack.Application.Activities.Models;
using FitTrack.Application.Auth.Models;
using FitTrack.Application.Exercises.Models;
using FitTrack.Application.Plans.Models;
using FitTrack.Application.Programs.Models;
using FitTrack.Application.Stats.Models;
using FitTrack.Infrastructure.Persistence;
using Microsoft.Extensions.DependencyInjection;

namespace FitTrack.Tests.Integration;

public sealed class CrossModuleProgramPlanActivityReviewTests
{
    [Fact]
    public async Task ArchivedProgram_PreservesHistoricalPlanActivitySnapshotsAndStats_WhileRejectingNewPlans_US04_T09_T11()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();
        await SeedLibraryAsync(factory);

        using var client = factory.CreateClient();
        await RegisterAndAuthenticateAsync(client, "arsiv.snapshot@fittrack.test", "Sporcu Snapshot");

        var categories = await client.GetFromJsonAsync<List<CategoryDto>>("/api/categories");
        Assert.NotNull(categories);
        var mobilityCategory = Assert.Single(categories, c => c.Name == "Esneklik");

        var customExerciseResponse = await client.PostAsJsonAsync(
            "/api/exercises",
            new CreateCustomExerciseRequest(mobilityCategory.Id, "Kalça Mobilizasyonu", "Özel ısınma"));
        Assert.Equal(HttpStatusCode.Created, customExerciseResponse.StatusCode);
        var customExercise = await customExerciseResponse.Content.ReadFromJsonAsync<ExerciseDto>();
        Assert.NotNull(customExercise);

        var exercises = await client.GetFromJsonAsync<List<ExerciseDto>>("/api/exercises");
        Assert.NotNull(exercises);
        var squat = Assert.Single(exercises, e => e.Name == "Squat");

        var createProgramResponse = await client.PostAsJsonAsync(
            "/api/programs",
            new CreateProgramRequest("Mobilite ve Kuvvet v1", [customExercise.Id, squat.Id]));
        Assert.Equal(HttpStatusCode.Created, createProgramResponse.StatusCode);
        var program = await createProgramResponse.Content.ReadFromJsonAsync<ProgramDetailDto>();
        Assert.NotNull(program);

        var today = DateOnly.FromDateTime(factory.TimeProvider.GetUtcNow().UtcDateTime);

        var planResponse = await client.PostAsJsonAsync(
            "/api/plans",
            new CreatePlanRequest(program.Id, today));
        Assert.Equal(HttpStatusCode.Created, planResponse.StatusCode);
        var plan = await planResponse.Content.ReadFromJsonAsync<PlanDto>();
        Assert.NotNull(plan);

        var activityResponse = await client.PostAsJsonAsync(
            "/api/activities",
            new CreateActivityRequest(
                plan.Id,
                today,
                "Mobilite ve Kuvvet v1 Kaydı",
                "Form çok iyiydi",
                [
                    new ActivityItemRequest(customExercise.Id, 2, 12),
                    new ActivityItemRequest(squat.Id, 4, 8)
                ]));
        Assert.Equal(HttpStatusCode.Created, activityResponse.StatusCode);
        var createdActivity = await activityResponse.Content.ReadFromJsonAsync<ActivityDto>();
        Assert.NotNull(createdActivity);

        var updateProgramResponse = await client.PutAsJsonAsync(
            $"/api/programs/{program.Id}",
            new UpdateProgramRequest("Sadece Squat v2", [squat.Id]));
        Assert.Equal(HttpStatusCode.OK, updateProgramResponse.StatusCode);

        var archiveResponse = await client.DeleteAsync($"/api/programs/{program.Id}");
        Assert.Equal(HttpStatusCode.NoContent, archiveResponse.StatusCode);

        var newPlanForArchivedProgramResponse = await client.PostAsJsonAsync(
            "/api/plans",
            new CreatePlanRequest(program.Id, today.AddDays(1)));
        Assert.Equal(HttpStatusCode.NotFound, newPlanForArchivedProgramResponse.StatusCode);
        Assert.Equal(
            "application/problem+json",
            newPlanForArchivedProgramResponse.Content.Headers.ContentType?.MediaType);

        var persistedActivity = await client.GetFromJsonAsync<ActivityDto>(
            $"/api/activities/{createdActivity.Id}");
        Assert.NotNull(persistedActivity);
        Assert.Equal("Mobilite ve Kuvvet v1 Kaydı", persistedActivity.TitleSnapshot);
        Assert.Equal("Form çok iyiydi", persistedActivity.Notes);
        Assert.Equal(2, persistedActivity.Items.Count);
        Assert.Equal("Kalça Mobilizasyonu", persistedActivity.Items[0].ExerciseNameSnapshot);
        Assert.Equal("Esneklik", persistedActivity.Items[0].CategorySnapshot);
        Assert.Equal(2, persistedActivity.Items[0].Sets);
        Assert.Equal(12, persistedActivity.Items[0].Repetitions);
        Assert.Equal("Squat", persistedActivity.Items[1].ExerciseNameSnapshot);
        Assert.Equal("Kuvvet", persistedActivity.Items[1].CategorySnapshot);

        var persistedPlans = await client.GetFromJsonAsync<List<PlanDto>>("/api/plans");
        Assert.NotNull(persistedPlans);
        var completedPlan = Assert.Single(persistedPlans);
        Assert.Equal("Completed", completedPlan.Status);
        Assert.False(string.IsNullOrWhiteSpace(completedPlan.ProgramName));

        var stats = await client.GetFromJsonAsync<ActivityStatsDto>("/api/stats");
        Assert.NotNull(stats);
        Assert.Equal(1, stats.TotalActivities);
        Assert.Equal(2, stats.TotalExerciseItems);
        Assert.Contains(
            stats.CategoryDistribution,
            c => c.CategoryName == "Esneklik" && c.ExerciseItemCount == 1 && c.ActivityCount == 1);
        Assert.Contains(
            stats.CategoryDistribution,
            c => c.CategoryName == "Kuvvet" && c.ExerciseItemCount == 1 && c.ActivityCount == 1);
    }

    [Fact]
    public async Task DeletingActivity_WhenLinkedProgramWasAlreadyArchived_CancelsPlanInsteadOfResurrectingPlannedState_T04_T11()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();
        await SeedLibraryAsync(factory);

        using var client = factory.CreateClient();
        await RegisterAndAuthenticateAsync(client, "arsiv.silme@fittrack.test", "Sporcu Arşiv");

        var exercises = await client.GetFromJsonAsync<List<ExerciseDto>>("/api/exercises");
        Assert.NotNull(exercises);
        var squat = Assert.Single(exercises, e => e.Name == "Squat");

        var programResponse = await client.PostAsJsonAsync(
            "/api/programs",
            new CreateProgramRequest("Gelecek Planlı Program", [squat.Id]));
        Assert.Equal(HttpStatusCode.Created, programResponse.StatusCode);
        var program = await programResponse.Content.ReadFromJsonAsync<ProgramDetailDto>();
        Assert.NotNull(program);

        var today = DateOnly.FromDateTime(factory.TimeProvider.GetUtcNow().UtcDateTime);
        var tomorrow = today.AddDays(1);

        var planResponse = await client.PostAsJsonAsync(
            "/api/plans",
            new CreatePlanRequest(program.Id, tomorrow));
        Assert.Equal(HttpStatusCode.Created, planResponse.StatusCode);
        var plan = await planResponse.Content.ReadFromJsonAsync<PlanDto>();
        Assert.NotNull(plan);

        var archiveWhilePlannedResponse = await client.DeleteAsync($"/api/programs/{program.Id}");
        Assert.Equal(HttpStatusCode.Conflict, archiveWhilePlannedResponse.StatusCode);

        var completeResponse = await client.PostAsJsonAsync(
            "/api/activities",
            new CreateActivityRequest(
                plan.Id,
                today,
                "Erken Tamamlanan Plan",
                null,
                [new ActivityItemRequest(squat.Id, 3, 10)]));
        Assert.Equal(HttpStatusCode.Created, completeResponse.StatusCode);
        var activity = await completeResponse.Content.ReadFromJsonAsync<ActivityDto>();
        Assert.NotNull(activity);

        var archiveAfterCompletionResponse = await client.DeleteAsync($"/api/programs/{program.Id}");
        Assert.Equal(HttpStatusCode.NoContent, archiveAfterCompletionResponse.StatusCode);

        var deleteActivityResponse = await client.DeleteAsync($"/api/activities/{activity.Id}");
        Assert.Equal(HttpStatusCode.NoContent, deleteActivityResponse.StatusCode);

        var plansAfterDelete = await client.GetFromJsonAsync<List<PlanDto>>("/api/plans");
        Assert.NotNull(plansAfterDelete);
        var resultingPlan = Assert.Single(plansAfterDelete);
        Assert.Equal("Cancelled", resultingPlan.Status);
    }

    [Fact]
    public async Task PlansAndActivities_EnforceCrossUserCustomExerciseAndPlanOwnership_AndValidateInputsBeforeDatabaseLookup_T08()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();
        await SeedLibraryAsync(factory);

        using var clientA = factory.CreateClient();
        await RegisterAndAuthenticateAsync(clientA, "review.a@fittrack.test", "Sporcu A");

        using var clientB = factory.CreateClient();
        await RegisterAndAuthenticateAsync(clientB, "review.b@fittrack.test", "Sporcu B");

        var categories = await clientA.GetFromJsonAsync<List<CategoryDto>>("/api/categories");
        Assert.NotNull(categories);
        var customExerciseResponse = await clientA.PostAsJsonAsync(
            "/api/exercises",
            new CreateCustomExerciseRequest(categories[0].Id, "A Özel Hareketi", null));
        Assert.Equal(HttpStatusCode.Created, customExerciseResponse.StatusCode);
        var userACustomExercise = await customExerciseResponse.Content.ReadFromJsonAsync<ExerciseDto>();
        Assert.NotNull(userACustomExercise);

        var sharedExercises = await clientB.GetFromJsonAsync<List<ExerciseDto>>("/api/exercises");
        Assert.NotNull(sharedExercises);
        var squat = Assert.Single(sharedExercises, e => e.Name == "Squat");

        var userAProgramResponse = await clientA.PostAsJsonAsync(
            "/api/programs",
            new CreateProgramRequest("A Programı", [userACustomExercise.Id]));
        Assert.Equal(HttpStatusCode.Created, userAProgramResponse.StatusCode);
        var userAProgram = await userAProgramResponse.Content.ReadFromJsonAsync<ProgramDetailDto>();
        Assert.NotNull(userAProgram);

        var today = DateOnly.FromDateTime(factory.TimeProvider.GetUtcNow().UtcDateTime);

        var userAPlanResponse = await clientA.PostAsJsonAsync(
            "/api/plans",
            new CreatePlanRequest(userAProgram.Id, today));
        Assert.Equal(HttpStatusCode.Created, userAPlanResponse.StatusCode);
        var userAPlan = await userAPlanResponse.Content.ReadFromJsonAsync<PlanDto>();
        Assert.NotNull(userAPlan);

        Assert.Equal(
            HttpStatusCode.NotFound,
            (await clientB.PostAsJsonAsync("/api/plans", new CreatePlanRequest(userAProgram.Id, today))).StatusCode);

        Assert.Equal(
            HttpStatusCode.NotFound,
            (await clientB.PostAsync($"/api/plans/{userAPlan.Id}/cancel", null)).StatusCode);

        Assert.Equal(
            HttpStatusCode.NotFound,
            (await clientB.PostAsJsonAsync(
                "/api/activities",
                new CreateActivityRequest(
                    userAPlan.Id,
                    today,
                    "B Başkasının Planı",
                    null,
                    [new ActivityItemRequest(squat.Id, 3, 10)]))).StatusCode);

        Assert.Equal(
            HttpStatusCode.NotFound,
            (await clientB.PostAsJsonAsync(
                "/api/activities",
                new CreateActivityRequest(
                    null,
                    today,
                    "B Başkasının Egzersizi",
                    null,
                    [new ActivityItemRequest(userACustomExercise.Id, 3, 10)]))).StatusCode);

        var userBActivityResponse = await clientB.PostAsJsonAsync(
            "/api/activities",
            new CreateActivityRequest(
                null,
                today,
                "B Geçerli Kayıt",
                null,
                [new ActivityItemRequest(squat.Id, 3, 10)]));
        Assert.Equal(HttpStatusCode.Created, userBActivityResponse.StatusCode);
        var userBActivity = await userBActivityResponse.Content.ReadFromJsonAsync<ActivityDto>();
        Assert.NotNull(userBActivity);

        Assert.Equal(
            HttpStatusCode.NotFound,
            (await clientB.PutAsJsonAsync(
                $"/api/activities/{userBActivity.Id}",
                new UpdateActivityRequest(
                    today,
                    "B Güncellemede Başkasının Egzersizi",
                    null,
                    [new ActivityItemRequest(userACustomExercise.Id, 3, 10)]))).StatusCode);

        var invalidPayloadWithInaccessibleExerciseResponse = await clientB.PostAsJsonAsync(
            "/api/activities",
            new CreateActivityRequest(
                Guid.Empty,
                today.AddDays(2),
                "   ",
                new string('x', 1001),
                [new ActivityItemRequest(userACustomExercise.Id, 0, -1)]));
        Assert.Equal(HttpStatusCode.BadRequest, invalidPayloadWithInaccessibleExerciseResponse.StatusCode);

        using (var doc = JsonDocument.Parse(await invalidPayloadWithInaccessibleExerciseResponse.Content.ReadAsStringAsync()))
        {
            Assert.Equal(400, doc.RootElement.GetProperty("status").GetInt32());
            Assert.Equal("validation_error", doc.RootElement.GetProperty("errorCode").GetString());
            var errors = doc.RootElement.GetProperty("errors");
            Assert.True(errors.TryGetProperty("planId", out _));
            Assert.True(errors.TryGetProperty("activityDate", out _));
            Assert.True(errors.TryGetProperty("title", out _));
            Assert.True(errors.TryGetProperty("notes", out _));
            Assert.True(errors.TryGetProperty("items[0].sets", out _));
            Assert.True(errors.TryGetProperty("items[0].repetitions", out _));
        }

        var userAPlans = await clientA.GetFromJsonAsync<List<PlanDto>>("/api/plans");
        Assert.NotNull(userAPlans);
        Assert.Equal("Planned", Assert.Single(userAPlans).Status);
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
