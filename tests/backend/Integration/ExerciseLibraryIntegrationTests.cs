using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using FitTrack.Application.Auth.Models;
using FitTrack.Application.Exercises.Models;
using FitTrack.Application.Programs.Models;
using FitTrack.Infrastructure.Persistence;
using Microsoft.Extensions.DependencyInjection;

namespace FitTrack.Tests.Integration;

public sealed class ExerciseLibraryIntegrationTests
{
    [Fact]
    public async Task CategoryAndExerciseEndpoints_WithoutBearerToken_Return401ProblemDetails_T07()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();
        using var client = factory.CreateClient();

        var categoriesResponse = await client.GetAsync("/api/categories");
        var listResponse = await client.GetAsync("/api/exercises");
        var createResponse = await client.PostAsJsonAsync(
            "/api/exercises",
            new CreateCustomExerciseRequest(1, "Özel Hareket", "Açıklama"));

        Assert.Equal(HttpStatusCode.Unauthorized, categoriesResponse.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, listResponse.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, createResponse.StatusCode);
    }

    [Fact]
    public async Task Seeder_IsIdempotent_AndListsCategoriesAndFilteredExercises_US02()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();

        using (var seedScope = factory.Services.CreateScope())
        {
            var dbContext = seedScope.ServiceProvider.GetRequiredService<FitTrackDbContext>();
            var firstSeed = await ExerciseLibrarySeeder.SeedAsync(dbContext);
            Assert.Equal(5, firstSeed.AddedCategories);
            Assert.Equal(16, firstSeed.AddedExercises);

            var secondSeed = await ExerciseLibrarySeeder.SeedAsync(dbContext);
            Assert.Equal(0, secondSeed.AddedCategories);
            Assert.Equal(0, secondSeed.AddedExercises);
        }

        using var client = factory.CreateClient();
        await RegisterAndAuthenticateAsync(client, "kutuphane.liste@fittrack.test", "Sporcu Liste");

        var categories = await client.GetFromJsonAsync<List<CategoryDto>>("/api/categories");
        Assert.NotNull(categories);
        Assert.Equal(5, categories.Count);

        var strengthCategory = Assert.Single(categories, c => c.Name == "Kuvvet");

        var allExercises = await client.GetFromJsonAsync<List<ExerciseDto>>("/api/exercises");
        Assert.NotNull(allExercises);
        Assert.Equal(16, allExercises.Count);
        Assert.All(allExercises, item =>
        {
            Assert.False(item.IsCustom);
            Assert.False(string.IsNullOrWhiteSpace(item.CategoryName));
        });

        var byCategory = await client.GetFromJsonAsync<List<ExerciseDto>>(
            $"/api/exercises?categoryId={strengthCategory.Id}");
        Assert.NotNull(byCategory);
        Assert.Equal(4, byCategory.Count);
        Assert.All(byCategory, item => Assert.Equal(strengthCategory.Id, item.CategoryId));

        var bySearch = await client.GetFromJsonAsync<List<ExerciseDto>>(
            "/api/exercises?search=squat");
        Assert.NotNull(bySearch);
        var squat = Assert.Single(bySearch);
        Assert.Equal("Squat", squat.Name);

        var combined = await client.GetFromJsonAsync<List<ExerciseDto>>(
            $"/api/exercises?categoryId={strengthCategory.Id}&search=press");
        Assert.NotNull(combined);
        Assert.Equal(2, combined.Count);

        var emptyResult = await client.GetFromJsonAsync<List<ExerciseDto>>(
            "/api/exercises?search=eslesmeyen-hareket-xyz");
        Assert.NotNull(emptyResult);
        Assert.Empty(emptyResult);

        var invalidCategoryResponse = await client.GetAsync("/api/exercises?categoryId=0");
        Assert.Equal(HttpStatusCode.BadRequest, invalidCategoryResponse.StatusCode);
        Assert.Equal("application/problem+json", invalidCategoryResponse.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task CreateCustomExercise_ValidatesInput_AndEnforcesOwnershipIsolation()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();

        using (var seedScope = factory.Services.CreateScope())
        {
            var dbContext = seedScope.ServiceProvider.GetRequiredService<FitTrackDbContext>();
            await ExerciseLibrarySeeder.SeedAsync(dbContext);
        }

        using var clientA = factory.CreateClient();
        await RegisterAndAuthenticateAsync(clientA, "ozel.a@fittrack.test", "Sporcu A");

        using var clientB = factory.CreateClient();
        await RegisterAndAuthenticateAsync(clientB, "ozel.b@fittrack.test", "Sporcu B");

        var categories = await clientA.GetFromJsonAsync<List<CategoryDto>>("/api/categories");
        Assert.NotNull(categories);
        var targetCategory = categories[0];

        var missingNameResponse = await clientA.PostAsJsonAsync(
            "/api/exercises",
            new CreateCustomExerciseRequest(targetCategory.Id, "   ", "Geçersiz ad"));
        Assert.Equal(HttpStatusCode.BadRequest, missingNameResponse.StatusCode);

        var invalidCategoryResponse = await clientA.PostAsJsonAsync(
            "/api/exercises",
            new CreateCustomExerciseRequest(0, "Özel Hareket", null));
        Assert.Equal(HttpStatusCode.BadRequest, invalidCategoryResponse.StatusCode);

        var unknownCategoryResponse = await clientA.PostAsJsonAsync(
            "/api/exercises",
            new CreateCustomExerciseRequest(99999, "Bilinmeyen Kategori Hareketi", null));
        Assert.Equal(HttpStatusCode.NotFound, unknownCategoryResponse.StatusCode);

        using (var doc = JsonDocument.Parse(await unknownCategoryResponse.Content.ReadAsStringAsync()))
        {
            Assert.Equal(404, doc.RootElement.GetProperty("status").GetInt32());
            Assert.Equal("not_found", doc.RootElement.GetProperty("errorCode").GetString());
        }

        var createResponse = await clientA.PostAsJsonAsync(
            "/api/exercises",
            new CreateCustomExerciseRequest(
                targetCategory.Id,
                "  Tek Bacak Köprü  ",
                "  Kişisel denge hareketi  "));

        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);

        var created = await createResponse.Content.ReadFromJsonAsync<ExerciseDto>();
        Assert.NotNull(created);
        Assert.True(created.IsCustom);
        Assert.Equal("Tek Bacak Köprü", created.Name);
        Assert.Equal("Kişisel denge hareketi", created.Description);
        Assert.Equal(targetCategory.Id, created.CategoryId);
        Assert.Equal(targetCategory.Name, created.CategoryName);

        var listForA = await clientA.GetFromJsonAsync<List<ExerciseDto>>("/api/exercises?search=Tek Bacak");
        Assert.NotNull(listForA);
        Assert.Contains(listForA, item => item.Id == created.Id && item.IsCustom);

        var listForB = await clientB.GetFromJsonAsync<List<ExerciseDto>>("/api/exercises?search=Tek Bacak");
        Assert.NotNull(listForB);
        Assert.DoesNotContain(listForB, item => item.Id == created.Id);

        var ownerProgramResponse = await clientA.PostAsJsonAsync(
            "/api/programs",
            new CreateProgramRequest("Özel Egzersizli Program", [created.Id]));
        Assert.Equal(HttpStatusCode.Created, ownerProgramResponse.StatusCode);

        var otherUserProgramResponse = await clientB.PostAsJsonAsync(
            "/api/programs",
            new CreateProgramRequest("Başkasının Egzersizi", [created.Id]));
        Assert.Equal(HttpStatusCode.NotFound, otherUserProgramResponse.StatusCode);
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
