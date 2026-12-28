namespace FitTrack.Application.Activities.Models;

public sealed record ActivityItemDto(
    Guid Id,
    Guid ExerciseId,
    string ExerciseNameSnapshot,
    string CategorySnapshot,
    int? Sets,
    int? Repetitions,
    int SortOrder);

public sealed record ActivityDto(
    Guid Id,
    Guid? PlanId,
    DateOnly ActivityDate,
    string TitleSnapshot,
    string Notes,
    IReadOnlyList<ActivityItemDto> Items);

public sealed record ActivityItemRequest(
    Guid? ExerciseId,
    int? Sets,
    int? Repetitions);

public sealed record CreateActivityRequest(
    Guid? PlanId,
    DateOnly? ActivityDate,
    string? Title,
    string? Notes,
    IReadOnlyList<ActivityItemRequest>? Items);

public sealed record UpdateActivityRequest(
    DateOnly? ActivityDate,
    string? Title,
    string? Notes,
    IReadOnlyList<ActivityItemRequest>? Items);

public sealed record ActivityFilterQuery(
    DateOnly? From = null,
    DateOnly? To = null);
