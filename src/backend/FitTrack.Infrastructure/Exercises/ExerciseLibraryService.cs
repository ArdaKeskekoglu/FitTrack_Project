using FitTrack.Application.Common.Security;
using FitTrack.Application.Exercises.Interfaces;
using FitTrack.Application.Exercises.Models;
using FitTrack.Domain.Exceptions;
using FitTrack.Domain.Exercises;
using FitTrack.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace FitTrack.Infrastructure.Exercises;

public sealed class ExerciseLibraryService : IExerciseLibraryService
{
    private readonly FitTrackDbContext _dbContext;
    private readonly ICurrentUser _currentUser;
    private readonly IExerciseAccessPolicy _accessPolicy;

    public ExerciseLibraryService(
        FitTrackDbContext dbContext,
        ICurrentUser currentUser,
        IExerciseAccessPolicy accessPolicy)
    {
        _dbContext = dbContext;
        _currentUser = currentUser;
        _accessPolicy = accessPolicy;
    }

    public async Task<IReadOnlyList<CategoryDto>> ListCategoriesAsync(
        CancellationToken cancellationToken = default)
    {
        EnsureAuthenticatedUser();

        return await _dbContext.Categories
            .AsNoTracking()
            .OrderBy(category => category.Name)
            .ThenBy(category => category.Id)
            .Select(category => new CategoryDto(category.Id, category.Name))
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<ExerciseDto>> ListExercisesAsync(
        ExerciseFilterQuery query,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(query);
        var userId = EnsureAuthenticatedUser();

        if (query.CategoryId.HasValue && query.CategoryId.Value <= 0)
        {
            throw new DomainValidationException(
                "categoryId",
                "Geçerli bir kategori kimliği belirtilmelidir.");
        }

        var exercisesQuery = _dbContext.Exercises
            .AsNoTracking()
            .Include(exercise => exercise.Category)
            .WhereAccessibleTo(userId);

        if (query.CategoryId.HasValue)
        {
            var categoryId = query.CategoryId.Value;
            exercisesQuery = exercisesQuery.Where(exercise => exercise.CategoryId == categoryId);
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var normalizedSearch = query.Search.Trim().ToLowerInvariant();
            exercisesQuery = exercisesQuery.Where(exercise =>
                exercise.Name.ToLower().Contains(normalizedSearch)
                || exercise.Description.ToLower().Contains(normalizedSearch));
        }

        return await exercisesQuery
            .OrderBy(exercise => exercise.Name)
            .ThenBy(exercise => exercise.Id)
            .Select(exercise => new ExerciseDto(
                exercise.Id,
                exercise.CategoryId,
                exercise.Category != null ? exercise.Category.Name : string.Empty,
                exercise.Name,
                exercise.Description,
                exercise.OwnerId != null))
            .ToListAsync(cancellationToken);
    }

    public async Task<ExerciseDto> CreateCustomExerciseAsync(
        CreateCustomExerciseRequest request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        var userId = EnsureAuthenticatedUser();

        if (!request.CategoryId.HasValue || request.CategoryId.Value <= 0)
        {
            throw new DomainValidationException(
                "categoryId",
                "Geçerli bir egzersiz kategorisi seçilmelidir.");
        }

        var categoryId = request.CategoryId.Value;
        var exercise = Exercise.CreateCustom(
            userId,
            categoryId,
            request.Name,
            request.Description);

        await _accessPolicy.EnsureCategoryExistsAsync(categoryId, cancellationToken);

        var categoryName = await _dbContext.Categories
            .AsNoTracking()
            .Where(category => category.Id == categoryId)
            .Select(category => category.Name)
            .SingleAsync(cancellationToken);

        _dbContext.Exercises.Add(exercise);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return new ExerciseDto(
            exercise.Id,
            exercise.CategoryId,
            categoryName,
            exercise.Name,
            exercise.Description,
            exercise.IsCustom);
    }

    private Guid EnsureAuthenticatedUser()
    {
        if (!_currentUser.IsAuthenticated || !_currentUser.UserId.HasValue || _currentUser.UserId.Value == Guid.Empty)
        {
            throw new UnauthorizedDomainException();
        }

        return _currentUser.UserId.Value;
    }
}
