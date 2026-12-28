using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using FitTrack.Application.Auth.Models;
using FitTrack.Application.Programs.Models;
using FitTrack.Domain.Exercises;
using FitTrack.Domain.Plans;
using FitTrack.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace FitTrack.Tests.Integration;

public sealed class ProgramsIntegrationTests
{
    [Fact]
    public async Task ProgramsEndpoints_WithoutBearerToken_Return401ProblemDetails_T07()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();
        using var client = factory.CreateClient();

        var randomId = Guid.NewGuid();

        var listResponse = await client.GetAsync("/api/programs");
        var getResponse = await client.GetAsync($"/api/programs/{randomId}");
        var createResponse = await client.PostAsJsonAsync(
            "/api/programs",
            new CreateProgramRequest("Program", [Guid.NewGuid()]));
        var updateResponse = await client.PutAsJsonAsync(
            $"/api/programs/{randomId}",
            new UpdateProgramRequest("Program", [Guid.NewGuid()]));
        var deleteResponse = await client.DeleteAsync($"/api/programs/{randomId}");

        Assert.Equal(HttpStatusCode.Unauthorized, listResponse.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, getResponse.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, createResponse.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, updateResponse.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, deleteResponse.StatusCode);
    }

    [Fact]
    public async Task CreateGetListAndUpdateProgram_PreservesExerciseOrderingAndValidatesRules_T01_T02()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();

        using var clientA = factory.CreateClient();
        var authA = await RegisterAndAuthenticateAsync(clientA, "program.a@fittrack.test", "Sporcu A");

        var seeded = await SeedLibraryAsync(factory, authA.User.Id, Guid.NewGuid(), createOtherUser: true);

        var blankNameResponse = await clientA.PostAsJsonAsync(
            "/api/programs",
            new CreateProgramRequest("   ", [seeded.SharedSquatId]));
        Assert.Equal(HttpStatusCode.BadRequest, blankNameResponse.StatusCode);

        var duplicateExercisesResponse = await clientA.PostAsJsonAsync(
            "/api/programs",
            new CreateProgramRequest("Çift Hareket", [seeded.SharedSquatId, seeded.SharedSquatId]));
        Assert.Equal(HttpStatusCode.BadRequest, duplicateExercisesResponse.StatusCode);

        var otherUserPrivateExerciseResponse = await clientA.PostAsJsonAsync(
            "/api/programs",
            new CreateProgramRequest("Yetkisiz Egzersiz", [seeded.SharedSquatId, seeded.OtherUserCustomId]));
        Assert.Equal(HttpStatusCode.NotFound, otherUserPrivateExerciseResponse.StatusCode);

        var createResponse = await clientA.PostAsJsonAsync(
            "/api/programs",
            new CreateProgramRequest(
                "  Tam Vücut Rutini  ",
                [seeded.OwnerCustomId, seeded.SharedPlankId, seeded.SharedSquatId]));

        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);

        var created = await createResponse.Content.ReadFromJsonAsync<ProgramDetailDto>();
        Assert.NotNull(created);
        Assert.Equal("Tam Vücut Rutini", created.Name);
        Assert.Equal(
            [seeded.OwnerCustomId, seeded.SharedPlankId, seeded.SharedSquatId],
            created.Exercises.Select(item => item.ExerciseId).ToArray());
        Assert.Equal([1, 2, 3], created.Exercises.Select(item => item.SortOrder).ToArray());
        Assert.True(created.Exercises[0].IsCustom);
        Assert.False(created.Exercises[1].IsCustom);

        var updateResponse = await clientA.PutAsJsonAsync(
            $"/api/programs/{created.Id}",
            new UpdateProgramRequest(
                "  Alt Gövde ve Merkez  ",
                [seeded.SharedSquatId, seeded.OwnerCustomId]));

        Assert.Equal(HttpStatusCode.OK, updateResponse.StatusCode);

        var fetched = await clientA.GetFromJsonAsync<ProgramDetailDto>($"/api/programs/{created.Id}");
        Assert.NotNull(fetched);
        Assert.Equal("Alt Gövde ve Merkez", fetched.Name);
        Assert.Equal(
            [seeded.SharedSquatId, seeded.OwnerCustomId],
            fetched.Exercises.Select(item => item.ExerciseId).ToArray());
        Assert.Equal([1, 2], fetched.Exercises.Select(item => item.SortOrder).ToArray());

        var myList = await clientA.GetFromJsonAsync<IReadOnlyList<ProgramDetailDto>>("/api/programs");
        Assert.NotNull(myList);
        Assert.Single(myList);
        Assert.Equal(created.Id, myList[0].Id);
    }

    [Fact]
    public async Task OtherUserAccessingUpdatingOrArchivingProgram_Returns404AndDataRemainsUnchanged_T08()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();

        using var clientA = factory.CreateClient();
        using var clientB = factory.CreateClient();

        var authA = await RegisterAndAuthenticateAsync(clientA, "sahip@fittrack.test", "Sahip Sporcu");
        var authB = await RegisterAndAuthenticateAsync(clientB, "diger@fittrack.test", "Diğer Sporcu");

        var seeded = await SeedLibraryAsync(factory, authA.User.Id, authB.User.Id, createOtherUser: false);

        var createResponse = await clientA.PostAsJsonAsync(
            "/api/programs",
            new CreateProgramRequest("Sahibin Programı", [seeded.SharedSquatId, seeded.OwnerCustomId]));
        var ownerProgram = await createResponse.Content.ReadFromJsonAsync<ProgramDetailDto>();
        Assert.NotNull(ownerProgram);

        var listForB = await clientB.GetFromJsonAsync<IReadOnlyList<ProgramDetailDto>>("/api/programs");
        Assert.NotNull(listForB);
        Assert.Empty(listForB);

        var getByB = await clientB.GetAsync($"/api/programs/{ownerProgram.Id}");
        var putByB = await clientB.PutAsJsonAsync(
            $"/api/programs/{ownerProgram.Id}",
            new UpdateProgramRequest("Ele Geçirilen Ad", [seeded.SharedPlankId]));
        var deleteByB = await clientB.DeleteAsync($"/api/programs/{ownerProgram.Id}");

        Assert.Equal(HttpStatusCode.NotFound, getByB.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, putByB.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, deleteByB.StatusCode);

        var intactOwnerProgram = await clientA.GetFromJsonAsync<ProgramDetailDto>(
            $"/api/programs/{ownerProgram.Id}");
        Assert.NotNull(intactOwnerProgram);
        Assert.Equal("Sahibin Programı", intactOwnerProgram.Name);
        Assert.Equal(2, intactOwnerProgram.Exercises.Count);
    }

    [Fact]
    public async Task ArchiveProgram_WithActiveFuturePlanReturns409_AfterCancellationSoftDeletesAndPreservesHistory_T11()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();

        using var client = factory.CreateClient();
        var auth = await RegisterAndAuthenticateAsync(client, "arsiv@fittrack.test", "Arşiv Sporcu");
        var seeded = await SeedLibraryAsync(factory, auth.User.Id, Guid.Empty, createOtherUser: false);

        var createResponse = await client.PostAsJsonAsync(
            "/api/programs",
            new CreateProgramRequest("Kış Programı", [seeded.SharedSquatId]));
        var program = await createResponse.Content.ReadFromJsonAsync<ProgramDetailDto>();
        Assert.NotNull(program);

        Guid futurePlanId;
        Guid pastCompletedPlanId;

        using (var planScope = factory.Services.CreateScope())
        {
            var dbContext = planScope.ServiceProvider.GetRequiredService<FitTrackDbContext>();

            var pastPlan = Plan.Create(auth.User.Id, program.Id, new DateOnly(2026, 12, 20));
            pastPlan.MarkCompleted();

            var futurePlan = Plan.Create(auth.User.Id, program.Id, new DateOnly(2026, 12, 30));

            dbContext.Plans.AddRange(pastPlan, futurePlan);
            await dbContext.SaveChangesAsync();

            pastCompletedPlanId = pastPlan.Id;
            futurePlanId = futurePlan.Id;
        }

        var blockedArchive = await client.DeleteAsync($"/api/programs/{program.Id}");
        Assert.Equal(HttpStatusCode.Conflict, blockedArchive.StatusCode);
        Assert.Equal("application/problem+json", blockedArchive.Content.Headers.ContentType?.MediaType);

        using (var conflictDoc = JsonDocument.Parse(await blockedArchive.Content.ReadAsStringAsync()))
        {
            Assert.Equal(409, conflictDoc.RootElement.GetProperty("status").GetInt32());
            Assert.Equal("conflict", conflictDoc.RootElement.GetProperty("errorCode").GetString());
        }

        using (var cancelScope = factory.Services.CreateScope())
        {
            var dbContext = cancelScope.ServiceProvider.GetRequiredService<FitTrackDbContext>();
            var futurePlan = await dbContext.Plans.SingleAsync(item => item.Id == futurePlanId);
            futurePlan.Cancel();
            await dbContext.SaveChangesAsync();
        }

        var succeededArchive = await client.DeleteAsync($"/api/programs/{program.Id}");
        Assert.Equal(HttpStatusCode.NoContent, succeededArchive.StatusCode);

        var activePrograms = await client.GetFromJsonAsync<IReadOnlyList<ProgramDetailDto>>("/api/programs");
        Assert.NotNull(activePrograms);
        Assert.Empty(activePrograms);

        var getArchived = await client.GetAsync($"/api/programs/{program.Id}");
        Assert.Equal(HttpStatusCode.NotFound, getArchived.StatusCode);

        using var verifyScope = factory.Services.CreateScope();
        var verifyDb = verifyScope.ServiceProvider.GetRequiredService<FitTrackDbContext>();

        var softDeletedProgram = await verifyDb.Programs
            .AsNoTracking()
            .SingleAsync(item => item.Id == program.Id);
        Assert.True(softDeletedProgram.IsArchived);

        var preservedPastPlan = await verifyDb.Plans
            .AsNoTracking()
            .SingleAsync(item => item.Id == pastCompletedPlanId);
        Assert.Equal(PlanStatus.Completed, preservedPastPlan.Status);
    }

    private static async Task<AuthResponse> RegisterAndAuthenticateAsync(
        HttpClient client,
        string email,
        string displayName)
    {
        var response = await client.PostAsJsonAsync(
            "/api/auth/register",
            new RegisterRequest(email, "Antrenman2026", displayName));

        response.EnsureSuccessStatusCode();
        var auth = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(auth);

        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
        return auth;
    }

    private static async Task<(Guid SharedSquatId, Guid SharedPlankId, Guid OwnerCustomId, Guid OtherUserCustomId)> SeedLibraryAsync(
        TestDatabaseWebApplicationFactory factory,
        Guid ownerUserId,
        Guid otherUserId,
        bool createOtherUser)
    {
        using var scope = factory.Services.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<FitTrackDbContext>();

        if (createOtherUser)
        {
            var otherAuth = await scope.ServiceProvider
                .GetRequiredService<FitTrack.Application.Auth.Interfaces.IAuthService>()
                .RegisterAsync(new RegisterRequest("baska.ozel@fittrack.test", "Antrenman2026", "Başka Sporcu"));
            otherUserId = otherAuth.User.Id;
        }

        var category = await dbContext.Categories.FirstOrDefaultAsync()
            ?? Category.Create("Kuvvet");

        if (category.Id == 0)
        {
            dbContext.Categories.Add(category);
            await dbContext.SaveChangesAsync();
        }

        var squat = Exercise.CreateShared(category.Id, "Squat");
        var plank = Exercise.CreateShared(category.Id, "Plank");
        var ownerCustom = Exercise.CreateCustom(ownerUserId, category.Id, "Sahip Özel Hareket");

        dbContext.Exercises.AddRange(squat, plank, ownerCustom);

        var otherCustomId = Guid.Empty;
        if (otherUserId != Guid.Empty)
        {
            var otherCustom = Exercise.CreateCustom(otherUserId, category.Id, "Başkasının Özel Hareketi");
            dbContext.Exercises.Add(otherCustom);
            otherCustomId = otherCustom.Id;
        }

        await dbContext.SaveChangesAsync();

        return (squat.Id, plank.Id, ownerCustom.Id, otherCustomId);
    }
}
