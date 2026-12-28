using FitTrack.Application.Exercises.Interfaces;
using FitTrack.Domain.Exceptions;
using FitTrack.Domain.Exercises;
using FitTrack.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace FitTrack.Infrastructure.Exercises;

public sealed class ExerciseAccessPolicy : IExerciseAccessPolicy
{
    private const string MissingCategoryMessage = "Seçilen egzersiz kategorisi bulunamadı.";
    private const string MissingExerciseMessage = "İstenen egzersiz bulunamadı.";
    private const string MissingExercisesMessage = "Seçilen egzersizlerden biri veya birkaçı bulunamadı.";

    private readonly FitTrackDbContext _dbContext;

    public ExerciseAccessPolicy(FitTrackDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task EnsureCategoryExistsAsync(
        int categoryId,
        CancellationToken cancellationToken = default)
    {
        if (categoryId <= 0)
        {
            throw new DomainValidationException("categoryId", "Geçerli bir egzersiz kategorisi seçilmelidir.");
        }

        var exists = await _dbContext.Categories
            .AsNoTracking()
            .AnyAsync(category => category.Id == categoryId, cancellationToken);

        if (!exists)
        {
            throw new ResourceNotFoundException(MissingCategoryMessage);
        }
    }

    public async Task<Exercise> GetAccessibleByIdAsync(
        Guid exerciseId,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        EnsureAuthenticatedUser(userId);

        if (exerciseId == Guid.Empty)
        {
            throw new ResourceNotFoundException(MissingExerciseMessage);
        }

        var exercise = await _dbContext.Exercises
            .AsNoTracking()
            .Include(item => item.Category)
            .WhereAccessibleTo(userId)
            .SingleOrDefaultAsync(item => item.Id == exerciseId, cancellationToken);

        return exercise ?? throw new ResourceNotFoundException(MissingExerciseMessage);
    }

    public async Task<IReadOnlyDictionary<Guid, Exercise>> GetAccessibleByIdsOrThrowAsync(
        IReadOnlyCollection<Guid> exerciseIds,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(exerciseIds);
        EnsureAuthenticatedUser(userId);

        if (exerciseIds.Count == 0)
        {
            return new Dictionary<Guid, Exercise>();
        }

        var distinctIds = exerciseIds.Distinct().ToArray();
        if (distinctIds.Any(id => id == Guid.Empty))
        {
            throw new ResourceNotFoundException(MissingExercisesMessage);
        }

        var accessibleExercises = await _dbContext.Exercises
            .AsNoTracking()
            .Include(item => item.Category)
            .WhereAccessibleTo(userId)
            .Where(item => distinctIds.Contains(item.Id))
            .ToDictionaryAsync(item => item.Id, cancellationToken);

        if (accessibleExercises.Count != distinctIds.Length)
        {
            throw new ResourceNotFoundException(MissingExercisesMessage);
        }

        return accessibleExercises;
    }

    private static void EnsureAuthenticatedUser(Guid userId)
    {
        if (userId == Guid.Empty)
        {
            throw new UnauthorizedDomainException();
        }
    }
}
