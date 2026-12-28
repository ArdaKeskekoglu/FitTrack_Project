using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using FitTrack.Application.Activities.Models;
using FitTrack.Application.Auth.Models;
using FitTrack.Application.Exercises.Models;
using FitTrack.Application.Plans.Models;
using FitTrack.Application.Programs.Models;
using FitTrack.Application.Stats.Models;
using FitTrack.Infrastructure.Identity;
using FitTrack.Infrastructure.Persistence;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace FitTrack.Tests.Integration;

public sealed class AuthorizationAndNegativeRegressionTests
{
    public static TheoryData<string, string, string?> ProtectedEndpointCases()
    {
        var sampleId = "11111111-1111-1111-1111-111111111111";
        var exerciseId = "22222222-2222-2222-2222-222222222222";

        return new TheoryData<string, string, string?>
        {
            { "GET", "/api/me", null },
            { "PATCH", "/api/me", """{"displayName":"Test"}""" },
            { "GET", "/api/categories", null },
            { "GET", "/api/exercises", null },
            { "POST", "/api/exercises", """{"categoryId":1,"name":"Test"}""" },
            { "GET", "/api/programs", null },
            { "GET", $"/api/programs/{sampleId}", null },
            { "POST", "/api/programs", $$"""{"name":"Program","exerciseIds":["{{exerciseId}}"]}""" },
            { "PUT", $"/api/programs/{sampleId}", $$"""{"name":"Program","exerciseIds":["{{exerciseId}}"]}""" },
            { "DELETE", $"/api/programs/{sampleId}", null },
            { "GET", "/api/plans", null },
            { "POST", "/api/plans", $$"""{"programId":"{{sampleId}}","plannedDate":"2026-12-28"}""" },
            { "POST", $"/api/plans/{sampleId}/cancel", null },
            { "GET", "/api/activities", null },
            { "GET", $"/api/activities/{sampleId}", null },
            { "POST", "/api/activities", $$"""{"activityDate":"2026-12-28","title":"Antrenman","items":[{"exerciseId":"{{exerciseId}}","sets":3,"repetitions":10}]}""" },
            { "PUT", $"/api/activities/{sampleId}", $$"""{"activityDate":"2026-12-28","title":"Antrenman","items":[{"exerciseId":"{{exerciseId}}","sets":3,"repetitions":10}]}""" },
            { "DELETE", $"/api/activities/{sampleId}", null },
            { "GET", "/api/stats", null }
        };
    }

    [Theory]
    [MemberData(nameof(ProtectedEndpointCases))]
    public async Task AllProtectedEndpoints_WithoutAuthorizationHeader_Return401ProblemDetails_T07(
        string method,
        string path,
        string? jsonBody)
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();
        using var client = factory.CreateClient();

        using var request = new HttpRequestMessage(new HttpMethod(method), path);
        if (jsonBody is not null)
        {
            request.Content = new StringContent(jsonBody, Encoding.UTF8, "application/json");
        }

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        Assert.Contains(response.Headers.WwwAuthenticate, header => header.Scheme == "Bearer");

        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal(401, doc.RootElement.GetProperty("status").GetInt32());
        Assert.Equal("unauthorized", doc.RootElement.GetProperty("errorCode").GetString());
        Assert.False(string.IsNullOrWhiteSpace(doc.RootElement.GetProperty("traceId").GetString()));
    }

    [Fact]
    public async Task JwtValidation_RejectsWrongSchemeMalformedUnsignedWrongClaimsWrongAlgorithmAndInvalidSub_T07()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();
        using var client = factory.CreateClient();

        JwtOptions jwtOptions;
        SymmetricSecurityKey realSigningKey;
        using (var scope = factory.Services.CreateScope())
        {
            jwtOptions = scope.ServiceProvider.GetRequiredService<IOptions<JwtOptions>>().Value;
            realSigningKey = scope.ServiceProvider.GetRequiredService<IJwtSigningKeyProvider>().GetSigningKey();
        }

        var now = factory.TimeProvider.GetUtcNow().UtcDateTime;
        var validUserId = Guid.NewGuid().ToString();
        var wrongSigningKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes("different-secret-key-with-at-least-32-bytes-length!!"));
        var longKeyForHs384 = new SymmetricSecurityKey(
            realSigningKey.Key.Concat(realSigningKey.Key).ToArray());

        var unsignedAlgNoneJwt =
            Base64UrlEncoder.Encode("""{"alg":"none","typ":"JWT"}""")
            + "."
            + Base64UrlEncoder.Encode($$"""{"sub":"{{validUserId}}","iss":"{{jwtOptions.Issuer}}","aud":"{{jwtOptions.Audience}}","exp":1999999999}""")
            + ".";

        var invalidAuthorizationHeaders = new (string Scheme, string Parameter)[]
        {
            ("Basic", Convert.ToBase64String(Encoding.UTF8.GetBytes("sporcu@fittrack.test:Antrenman2026"))),
            ("Bearer", "not-a-valid-jwt-token"),
            ("Bearer", unsignedAlgNoneJwt),
            ("Bearer", BuildJwt(wrongSigningKey, SecurityAlgorithms.HmacSha256, jwtOptions.Issuer, jwtOptions.Audience, validUserId, now)),
            ("Bearer", BuildJwt(realSigningKey, SecurityAlgorithms.HmacSha256, "https://evil.issuer.test", jwtOptions.Audience, validUserId, now)),
            ("Bearer", BuildJwt(realSigningKey, SecurityAlgorithms.HmacSha256, jwtOptions.Issuer, "evil-audience", validUserId, now)),
            ("Bearer", BuildJwt(longKeyForHs384, SecurityAlgorithms.HmacSha384, jwtOptions.Issuer, jwtOptions.Audience, validUserId, now)),
            ("Bearer", BuildJwt(realSigningKey, SecurityAlgorithms.HmacSha256, jwtOptions.Issuer, jwtOptions.Audience, "not-a-guid", now)),
            ("Bearer", BuildJwt(realSigningKey, SecurityAlgorithms.HmacSha256, jwtOptions.Issuer, jwtOptions.Audience, Guid.Empty.ToString(), now))
        };

        var targetPaths = new[] { "/api/me", "/api/programs", "/api/plans", "/api/activities", "/api/stats" };

        foreach (var (scheme, parameter) in invalidAuthorizationHeaders)
        {
            foreach (var targetPath in targetPaths)
            {
                using var request = new HttpRequestMessage(HttpMethod.Get, targetPath);
                request.Headers.Authorization = new AuthenticationHeaderValue(scheme, parameter);

                var response = await client.SendAsync(request);
                Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
                Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
            }
        }
    }

    [Fact]
    public async Task SpoofedClientUserIdAndOwnerIdFields_AreIgnoredAcrossAllWriteEndpoints()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();
        await SeedLibraryAsync(factory);

        using var clientA = factory.CreateClient();
        var authA = await RegisterAndAuthenticateAsync(clientA, "spoof.a@fittrack.test", "Sporcu A");

        using var clientB = factory.CreateClient();
        var authB = await RegisterAndAuthenticateAsync(clientB, "spoof.b@fittrack.test", "Sporcu B");

        var categories = await clientA.GetFromJsonAsync<List<CategoryDto>>("/api/categories");
        Assert.NotNull(categories);
        var today = DateOnly.FromDateTime(factory.TimeProvider.GetUtcNow().UtcDateTime);

        using var exercisePayload = CreateJsonContent(new
        {
            userId = authB.User.Id,
            ownerId = authB.User.Id,
            categoryId = categories[0].Id,
            name = "Token Sahibi Hareketi",
            description = "Sahte ownerId yok sayılmalı"
        });
        var exerciseResponse = await clientA.PostAsync("/api/exercises", exercisePayload);
        Assert.Equal(HttpStatusCode.Created, exerciseResponse.StatusCode);
        var createdExercise = await exerciseResponse.Content.ReadFromJsonAsync<ExerciseDto>();
        Assert.NotNull(createdExercise);

        using var programPayload = CreateJsonContent(new
        {
            userId = authB.User.Id,
            ownerId = authB.User.Id,
            name = "Token Sahibi Programı",
            exerciseIds = new[] { createdExercise.Id }
        });
        var programResponse = await clientA.PostAsync("/api/programs", programPayload);
        Assert.Equal(HttpStatusCode.Created, programResponse.StatusCode);
        var createdProgram = await programResponse.Content.ReadFromJsonAsync<ProgramDetailDto>();
        Assert.NotNull(createdProgram);

        using var planPayload = CreateJsonContent(new
        {
            userId = authB.User.Id,
            programId = createdProgram.Id,
            plannedDate = today.ToString("yyyy-MM-dd")
        });
        var planResponse = await clientA.PostAsync("/api/plans", planPayload);
        Assert.Equal(HttpStatusCode.Created, planResponse.StatusCode);
        var createdPlan = await planResponse.Content.ReadFromJsonAsync<PlanDto>();
        Assert.NotNull(createdPlan);

        using var activityPayload = CreateJsonContent(new
        {
            userId = authB.User.Id,
            planId = createdPlan.Id,
            activityDate = today.ToString("yyyy-MM-dd"),
            title = "Token Sahibi Aktivitesi",
            notes = "Sahte userId yok sayılmalı",
            items = new[]
            {
                new
                {
                    exerciseId = createdExercise.Id,
                    sets = 3,
                    repetitions = 12
                }
            }
        });
        var activityResponse = await clientA.PostAsync("/api/activities", activityPayload);
        Assert.Equal(HttpStatusCode.Created, activityResponse.StatusCode);

        var exercisesForB = await clientB.GetFromJsonAsync<List<ExerciseDto>>("/api/exercises?search=Token Sahibi");
        var programsForB = await clientB.GetFromJsonAsync<List<ProgramDetailDto>>("/api/programs");
        var plansForB = await clientB.GetFromJsonAsync<List<PlanDto>>("/api/plans");
        var activitiesForB = await clientB.GetFromJsonAsync<List<ActivityDto>>("/api/activities");
        var statsForB = await clientB.GetFromJsonAsync<ActivityStatsDto>("/api/stats");

        Assert.NotNull(exercisesForB);
        Assert.Empty(exercisesForB);
        Assert.NotNull(programsForB);
        Assert.Empty(programsForB);
        Assert.NotNull(plansForB);
        Assert.Empty(plansForB);
        Assert.NotNull(activitiesForB);
        Assert.Empty(activitiesForB);
        Assert.NotNull(statsForB);
        Assert.Equal(0, statsForB.TotalActivities);

        var statsForA = await clientA.GetFromJsonAsync<ActivityStatsDto>("/api/stats");
        Assert.NotNull(statsForA);
        Assert.Equal(1, statsForA.TotalActivities);
        Assert.Equal(authA.User.Id, (await clientA.GetFromJsonAsync<UserProfileDto>("/api/me"))!.Id);
    }

    [Fact]
    public async Task CrossTenantIdorProbes_ReturnIdentical404ProblemDetailsAsUnknownIds_WithoutMutatingData_T08_T12()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();
        await SeedLibraryAsync(factory);

        using var clientA = factory.CreateClient();
        await RegisterAndAuthenticateAsync(clientA, "idor.a@fittrack.test", "Sporcu A");

        using var clientB = factory.CreateClient();
        await RegisterAndAuthenticateAsync(clientB, "idor.b@fittrack.test", "Sporcu B");

        var categories = await clientA.GetFromJsonAsync<List<CategoryDto>>("/api/categories");
        Assert.NotNull(categories);
        var sharedExercises = await clientB.GetFromJsonAsync<List<ExerciseDto>>("/api/exercises");
        Assert.NotNull(sharedExercises);
        var squat = Assert.Single(sharedExercises, e => e.Name == "Squat");

        var customEx = await (await clientA.PostAsJsonAsync(
                "/api/exercises",
                new CreateCustomExerciseRequest(categories[0].Id, "Gizli A Egzersizi", null)))
            .Content.ReadFromJsonAsync<ExerciseDto>();
        Assert.NotNull(customEx);

        var programA = await (await clientA.PostAsJsonAsync(
                "/api/programs",
                new CreateProgramRequest("Gizli A Programı", [customEx.Id, squat.Id])))
            .Content.ReadFromJsonAsync<ProgramDetailDto>();
        Assert.NotNull(programA);

        var today = DateOnly.FromDateTime(factory.TimeProvider.GetUtcNow().UtcDateTime);

        var planA = await (await clientA.PostAsJsonAsync(
                "/api/plans",
                new CreatePlanRequest(programA.Id, today.AddDays(1))))
            .Content.ReadFromJsonAsync<PlanDto>();
        Assert.NotNull(planA);

        var activityA = await (await clientA.PostAsJsonAsync(
                "/api/activities",
                new CreateActivityRequest(
                    null,
                    today,
                    "Gizli A Aktivitesi",
                    "Özel not",
                    [new ActivityItemRequest(customEx.Id, 4, 10)])))
            .Content.ReadFromJsonAsync<ActivityDto>();
        Assert.NotNull(activityA);

        var nonExistentId = Guid.NewGuid();

        await AssertIdentical404DetailAsync(
            await clientB.GetAsync($"/api/programs/{programA.Id}"),
            await clientB.GetAsync($"/api/programs/{nonExistentId}"));

        await AssertIdentical404DetailAsync(
            await clientB.PutAsJsonAsync($"/api/programs/{programA.Id}", new UpdateProgramRequest("Saldırı", [squat.Id])),
            await clientB.PutAsJsonAsync($"/api/programs/{nonExistentId}", new UpdateProgramRequest("Saldırı", [squat.Id])));

        await AssertIdentical404DetailAsync(
            await clientB.DeleteAsync($"/api/programs/{programA.Id}"),
            await clientB.DeleteAsync($"/api/programs/{nonExistentId}"));

        await AssertIdentical404DetailAsync(
            await clientB.PostAsJsonAsync("/api/plans", new CreatePlanRequest(programA.Id, today)),
            await clientB.PostAsJsonAsync("/api/plans", new CreatePlanRequest(nonExistentId, today)));

        await AssertIdentical404DetailAsync(
            await clientB.PostAsync($"/api/plans/{planA.Id}/cancel", null),
            await clientB.PostAsync($"/api/plans/{nonExistentId}/cancel", null));

        await AssertIdentical404DetailAsync(
            await clientB.GetAsync($"/api/activities/{activityA.Id}"),
            await clientB.GetAsync($"/api/activities/{nonExistentId}"));

        await AssertIdentical404DetailAsync(
            await clientB.PutAsJsonAsync(
                $"/api/activities/{activityA.Id}",
                new UpdateActivityRequest(today, "Saldırı", null, [new ActivityItemRequest(squat.Id, 1, 1)])),
            await clientB.PutAsJsonAsync(
                $"/api/activities/{nonExistentId}",
                new UpdateActivityRequest(today, "Saldırı", null, [new ActivityItemRequest(squat.Id, 1, 1)])));

        await AssertIdentical404DetailAsync(
            await clientB.DeleteAsync($"/api/activities/{activityA.Id}"),
            await clientB.DeleteAsync($"/api/activities/{nonExistentId}"));

        await AssertIdentical404DetailAsync(
            await clientB.PostAsJsonAsync(
                "/api/activities",
                new CreateActivityRequest(null, today, "Deneme", null, [new ActivityItemRequest(customEx.Id, 3, 10)])),
            await clientB.PostAsJsonAsync(
                "/api/activities",
                new CreateActivityRequest(null, today, "Deneme", null, [new ActivityItemRequest(nonExistentId, 3, 10)])));

        var intactProgram = await clientA.GetFromJsonAsync<ProgramDetailDto>($"/api/programs/{programA.Id}");
        var intactPlans = await clientA.GetFromJsonAsync<List<PlanDto>>("/api/plans");
        var intactActivity = await clientA.GetFromJsonAsync<ActivityDto>($"/api/activities/{activityA.Id}");

        Assert.NotNull(intactProgram);
        Assert.Equal("Gizli A Programı", intactProgram.Name);
        Assert.NotNull(intactPlans);
        Assert.Equal("Planned", Assert.Single(intactPlans).Status);
        Assert.NotNull(intactActivity);
        Assert.Equal("Gizli A Aktivitesi", intactActivity.TitleSnapshot);
    }

    [Fact]
    public async Task NegativeValidationMalformedPayloadsAndConflicts_ReturnCleanProblemDetailsWithoutInternalLeaks()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();
        await SeedLibraryAsync(factory);

        using var client = factory.CreateClient();
        await RegisterAndAuthenticateAsync(client, "negatif.sinir@fittrack.test", "Sporcu Sınır");

        var categories = await client.GetFromJsonAsync<List<CategoryDto>>("/api/categories");
        Assert.NotNull(categories);
        var exercises = await client.GetFromJsonAsync<List<ExerciseDto>>("/api/exercises");
        Assert.NotNull(exercises);
        var squat = Assert.Single(exercises, e => e.Name == "Squat");
        var today = DateOnly.FromDateTime(factory.TimeProvider.GetUtcNow().UtcDateTime);

        using var malformedJson = new StringContent("""{"name": "eksik-json" """, Encoding.UTF8, "application/json");
        await AssertCleanProblemResponseAsync(
            await client.PostAsync("/api/programs", malformedJson),
            HttpStatusCode.BadRequest,
            "validation_error");

        await AssertCleanProblemResponseAsync(
            await client.GetAsync("/api/exercises?categoryId=gecersiz"),
            HttpStatusCode.BadRequest,
            "validation_error");

        await AssertCleanProblemResponseAsync(
            await client.GetAsync("/api/plans?from=2026-99-99"),
            HttpStatusCode.BadRequest,
            "validation_error");

        await AssertCleanProblemResponseAsync(
            await client.GetAsync($"/api/plans?from={today:yyyy-MM-dd}&to={today.AddDays(-1):yyyy-MM-dd}"),
            HttpStatusCode.BadRequest,
            "validation_error");

        await AssertCleanProblemResponseAsync(
            await client.GetAsync("/api/activities?to=gecersiz-tarih"),
            HttpStatusCode.BadRequest,
            "validation_error");

        await AssertCleanProblemResponseAsync(
            await client.GetAsync("/api/stats?from=gecersiz-tarih"),
            HttpStatusCode.BadRequest,
            "validation_error");

        await AssertCleanProblemResponseAsync(
            await client.PatchAsJsonAsync("/api/me", new UpdateProfileRequest(new string('A', 101))),
            HttpStatusCode.BadRequest,
            "validation_error");

        await AssertCleanProblemResponseAsync(
            await client.PostAsJsonAsync(
                "/api/exercises",
                new CreateCustomExerciseRequest(categories[0].Id, new string('E', 101), new string('D', 501))),
            HttpStatusCode.BadRequest,
            "validation_error");

        await AssertCleanProblemResponseAsync(
            await client.PostAsJsonAsync(
                "/api/programs",
                new CreateProgramRequest(new string('P', 101), [])),
            HttpStatusCode.BadRequest,
            "validation_error");

        await AssertCleanProblemResponseAsync(
            await client.PostAsJsonAsync(
                "/api/plans",
                new CreatePlanRequest(Guid.Empty, null)),
            HttpStatusCode.BadRequest,
            "validation_error");

        await AssertCleanProblemResponseAsync(
            await client.PostAsJsonAsync(
                "/api/activities",
                new CreateActivityRequest(
                    null,
                    today,
                    new string('T', 121),
                    new string('N', 1001),
                    [new ActivityItemRequest(squat.Id, 0, -5)])),
            HttpStatusCode.BadRequest,
            "validation_error");

        await AssertCleanProblemResponseAsync(
            await client.GetAsync("/api/programs/not-a-guid"),
            HttpStatusCode.NotFound,
            "not_found");

        var validProgram = await (await client.PostAsJsonAsync(
                "/api/programs",
                new CreateProgramRequest("Geçerli Program", [squat.Id])))
            .Content.ReadFromJsonAsync<ProgramDetailDto>();
        Assert.NotNull(validProgram);

        var validPlan = await (await client.PostAsJsonAsync(
                "/api/plans",
                new CreatePlanRequest(validProgram.Id, today.AddDays(1))))
            .Content.ReadFromJsonAsync<PlanDto>();
        Assert.NotNull(validPlan);

        var firstCancel = await client.PostAsync($"/api/plans/{validPlan.Id}/cancel", null);
        Assert.Equal(HttpStatusCode.OK, firstCancel.StatusCode);

        var secondCancel = await client.PostAsync($"/api/plans/{validPlan.Id}/cancel", null);
        await AssertCleanProblemResponseAsync(secondCancel, HttpStatusCode.Conflict, "conflict");
    }

    private static string BuildJwt(
        SecurityKey signingKey,
        string algorithm,
        string issuer,
        string audience,
        string subject,
        DateTime nowUtc)
    {
        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims:
            [
                new Claim(JwtRegisteredClaimNames.Sub, subject),
                new Claim(ClaimTypes.NameIdentifier, subject)
            ],
            notBefore: nowUtc,
            expires: nowUtc.AddMinutes(30),
            signingCredentials: new SigningCredentials(signingKey, algorithm));

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    private static StringContent CreateJsonContent(object payload)
    {
        return new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
    }

    private static async Task AssertIdentical404DetailAsync(
        HttpResponseMessage crossTenantResponse,
        HttpResponseMessage nonExistentResponse)
    {
        var crossBody = await AssertCleanProblemResponseAsync(
            crossTenantResponse,
            HttpStatusCode.NotFound,
            "not_found");
        var unknownBody = await AssertCleanProblemResponseAsync(
            nonExistentResponse,
            HttpStatusCode.NotFound,
            "not_found");

        using var crossDoc = JsonDocument.Parse(crossBody);
        using var unknownDoc = JsonDocument.Parse(unknownBody);

        Assert.Equal(
            unknownDoc.RootElement.GetProperty("detail").GetString(),
            crossDoc.RootElement.GetProperty("detail").GetString());
    }

    private static async Task<string> AssertCleanProblemResponseAsync(
        HttpResponseMessage response,
        HttpStatusCode expectedStatus,
        string expectedErrorCode)
    {
        Assert.Equal(expectedStatus, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);

        var rawBody = await response.Content.ReadAsStringAsync();
        Assert.DoesNotContain("StackTrace", rawBody, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("Npgsql", rawBody, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("Microsoft.EntityFrameworkCore", rawBody, StringComparison.OrdinalIgnoreCase);

        using var doc = JsonDocument.Parse(rawBody);
        Assert.Equal((int)expectedStatus, doc.RootElement.GetProperty("status").GetInt32());
        Assert.Equal(expectedErrorCode, doc.RootElement.GetProperty("errorCode").GetString());
        Assert.False(string.IsNullOrWhiteSpace(doc.RootElement.GetProperty("traceId").GetString()));

        return rawBody;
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
