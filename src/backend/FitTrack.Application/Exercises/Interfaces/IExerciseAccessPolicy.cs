using FitTrack.Domain.Exercises;

namespace FitTrack.Application.Exercises.Interfaces;

public interface IExerciseAccessPolicy
{
    Task EnsureCategoryExistsAsync(
        int categoryId,
        CancellationToken cancellationToken = default);

    Task<Exercise> GetAccessibleByIdAsync(
        Guid exerciseId,
        Guid userId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyDictionary<Guid, Exercise>> GetAccessibleByIdsOrThrowAsync(
        IReadOnlyCollection<Guid> exerciseIds,
        Guid userId,
        CancellationToken cancellationToken = default);
}
