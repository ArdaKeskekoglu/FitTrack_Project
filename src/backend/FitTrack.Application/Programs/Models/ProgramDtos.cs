namespace FitTrack.Application.Programs.Models;

public sealed record CreateProgramRequest(
    string? Name,
    IReadOnlyList<Guid>? ExerciseIds);

public sealed record UpdateProgramRequest(
    string? Name,
    IReadOnlyList<Guid>? ExerciseIds);

public sealed record ProgramExerciseItemDto(
    Guid ExerciseId,
    int CategoryId,
    string CategoryName,
    string Name,
    bool IsCustom,
    int SortOrder);

public sealed record ProgramDetailDto(
    Guid Id,
    string Name,
    IReadOnlyList<ProgramExerciseItemDto> Exercises);
