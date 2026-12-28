using FitTrack.Application.Exercises.Models;

namespace FitTrack.Application.Exercises.Interfaces;

public interface IExerciseLibraryService
{
    Task<IReadOnlyList<CategoryDto>> ListCategoriesAsync(
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<ExerciseDto>> ListExercisesAsync(
        ExerciseFilterQuery query,
        CancellationToken cancellationToken = default);

    Task<ExerciseDto> CreateCustomExerciseAsync(
        CreateCustomExerciseRequest request,
        CancellationToken cancellationToken = default);
}
