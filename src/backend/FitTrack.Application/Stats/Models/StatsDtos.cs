namespace FitTrack.Application.Stats.Models;

public sealed record StatsFilterQuery(
    DateOnly? From = null,
    DateOnly? To = null);

public sealed record CategoryDistributionItemDto(
    string CategoryName,
    int ExerciseItemCount,
    int ActivityCount);

public sealed record ActivityStatsDto(
    DateOnly? From,
    DateOnly? To,
    int TotalActivities,
    int TotalExerciseItems,
    IReadOnlyList<CategoryDistributionItemDto> CategoryDistribution);
