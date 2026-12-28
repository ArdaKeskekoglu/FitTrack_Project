using FitTrack.Domain.Exercises;

namespace FitTrack.Infrastructure.Exercises;

public static class ExerciseQueryExtensions
{
    public static IQueryable<Exercise> WhereAccessibleTo(
        this IQueryable<Exercise> query,
        Guid? userId)
    {
        ArgumentNullException.ThrowIfNull(query);

        if (userId.HasValue && userId.Value != Guid.Empty)
        {
            var ownerId = userId.Value;
            return query.Where(exercise => exercise.OwnerId == null || exercise.OwnerId == ownerId);
        }

        return query.Where(exercise => exercise.OwnerId == null);
    }
}
