using FitTrack.Application.Auth.Interfaces;
using FitTrack.Application.Auth.Models;
using FitTrack.Application.Exercises.Interfaces;
using FitTrack.Domain.Exceptions;
using FitTrack.Domain.Exercises;
using FitTrack.Infrastructure.Exercises;
using FitTrack.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace FitTrack.Tests.Integration;

public sealed class ExerciseAccessPolicyIntegrationTests
{
    [Fact]
    public async Task ExerciseAccessPolicy_EnforcesSharedVisibilityAndPrivateOwnershipIsolation()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();

        Guid userAId;
        Guid userBId;
        int categoryId;
        Guid sharedExerciseId;
        Guid userACustomId;
        Guid userBCustomId;

        using (var seedScope = factory.Services.CreateScope())
        {
            var authService = seedScope.ServiceProvider.GetRequiredService<IAuthService>();
            var userA = await authService.RegisterAsync(
                new RegisterRequest("kutuphane.a@fittrack.test", "Antrenman2026", "Sporcu A"));
            var userB = await authService.RegisterAsync(
                new RegisterRequest("kutuphane.b@fittrack.test", "Antrenman2026", "Sporcu B"));

            userAId = userA.User.Id;
            userBId = userB.User.Id;

            var dbContext = seedScope.ServiceProvider.GetRequiredService<FitTrackDbContext>();
            var category = Category.Create("Kuvvet");
            dbContext.Categories.Add(category);
            await dbContext.SaveChangesAsync();
            categoryId = category.Id;

            var sharedExercise = Exercise.CreateShared(categoryId, "Squat", "Temel alt gövde hareketi");
            var customA = Exercise.CreateCustom(userAId, categoryId, "Sporcu A Özel Hareket");
            var customB = Exercise.CreateCustom(userBId, categoryId, "Sporcu B Özel Hareket");

            dbContext.Exercises.AddRange(sharedExercise, customA, customB);
            await dbContext.SaveChangesAsync();

            sharedExerciseId = sharedExercise.Id;
            userACustomId = customA.Id;
            userBCustomId = customB.Id;
        }

        using var verifyScope = factory.Services.CreateScope();
        var policy = verifyScope.ServiceProvider.GetRequiredService<IExerciseAccessPolicy>();
        var verifyDb = verifyScope.ServiceProvider.GetRequiredService<FitTrackDbContext>();

        await policy.EnsureCategoryExistsAsync(categoryId);
        await Assert.ThrowsAsync<ResourceNotFoundException>(() =>
            policy.EnsureCategoryExistsAsync(categoryId + 999));
        await Assert.ThrowsAsync<DomainValidationException>(() =>
            policy.EnsureCategoryExistsAsync(0));

        var visibleToUserA = await verifyDb.Exercises
            .AsNoTracking()
            .WhereAccessibleTo(userAId)
            .Select(item => item.Id)
            .ToListAsync();

        Assert.Contains(sharedExerciseId, visibleToUserA);
        Assert.Contains(userACustomId, visibleToUserA);
        Assert.DoesNotContain(userBCustomId, visibleToUserA);

        var resolvedForUserA = await policy.GetAccessibleByIdsOrThrowAsync(
            [sharedExerciseId, userACustomId],
            userAId);

        Assert.Equal(2, resolvedForUserA.Count);
        Assert.Equal("Kuvvet", resolvedForUserA[sharedExerciseId].Category?.Name);

        var otherUserEx = await Assert.ThrowsAsync<ResourceNotFoundException>(() =>
            policy.GetAccessibleByIdsOrThrowAsync([sharedExerciseId, userBCustomId], userAId));

        var unknownEx = await Assert.ThrowsAsync<ResourceNotFoundException>(() =>
            policy.GetAccessibleByIdsOrThrowAsync([sharedExerciseId, Guid.NewGuid()], userAId));

        Assert.Equal(unknownEx.Message, otherUserEx.Message);

        await Assert.ThrowsAsync<ResourceNotFoundException>(() =>
            policy.GetAccessibleByIdAsync(userBCustomId, userAId));

        var userBOwnAccess = await policy.GetAccessibleByIdAsync(userBCustomId, userBId);
        Assert.Equal(userBCustomId, userBOwnAccess.Id);
    }

    [Fact]
    public async Task CategoryReferencedByExercise_CannotBeDeletedDueToRestrictConstraint()
    {
        await using var factory = new TestDatabaseWebApplicationFactory();
        await factory.InitializeAsync();

        int categoryId;
        using (var seedScope = factory.Services.CreateScope())
        {
            var seedDb = seedScope.ServiceProvider.GetRequiredService<FitTrackDbContext>();

            var category = Category.Create("Esneklik");
            seedDb.Categories.Add(category);
            await seedDb.SaveChangesAsync();
            categoryId = category.Id;

            var exercise = Exercise.CreateShared(categoryId, "Esneme Serisi");
            seedDb.Exercises.Add(exercise);
            await seedDb.SaveChangesAsync();
        }

        using var deleteScope = factory.Services.CreateScope();
        var deleteDb = deleteScope.ServiceProvider.GetRequiredService<FitTrackDbContext>();
        var categoryToDelete = await deleteDb.Categories.SingleAsync(item => item.Id == categoryId);

        deleteDb.Categories.Remove(categoryToDelete);
        await Assert.ThrowsAsync<DbUpdateException>(() => deleteDb.SaveChangesAsync());
    }
}
