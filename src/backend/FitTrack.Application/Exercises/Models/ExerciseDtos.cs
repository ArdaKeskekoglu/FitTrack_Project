namespace FitTrack.Application.Exercises.Models;

public sealed record CategoryDto(
    int Id,
    string Name);

public sealed record ExerciseDto(
    Guid Id,
    int CategoryId,
    string CategoryName,
    string Name,
    string Description,
    bool IsCustom);

public sealed record ExerciseFilterQuery(
    string? Search = null,
    int? CategoryId = null);

public sealed record CreateCustomExerciseRequest(
    int? CategoryId,
    string? Name,
    string? Description);
