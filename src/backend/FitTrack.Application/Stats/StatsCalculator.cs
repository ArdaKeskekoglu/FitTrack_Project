using FitTrack.Application.Stats.Models;
using FitTrack.Domain.Activities;
using FitTrack.Domain.Exceptions;

namespace FitTrack.Application.Stats;

public static class StatsCalculator
{
    public static ActivityStatsDto Calculate(
        IReadOnlyCollection<Activity> activities,
        DateOnly? from,
        DateOnly? to)
    {
        ArgumentNullException.ThrowIfNull(activities);

        if (from.HasValue && to.HasValue && from.Value > to.Value)
        {
            throw new DomainValidationException(
                "from",
                "Başlangıç tarihi bitiş tarihinden büyük olamaz.");
        }

        var filtered = activities
            .Where(activity =>
                (!from.HasValue || activity.ActivityDate >= from.Value)
                && (!to.HasValue || activity.ActivityDate <= to.Value))
            .ToArray();

        var totalActivities = filtered.Length;
        var totalExerciseItems = filtered.Sum(activity => activity.Items.Count);

        var categoryAccumulators = new Dictionary<string, (int ItemCount, HashSet<Guid> ActivityIds)>(
            StringComparer.OrdinalIgnoreCase);

        foreach (var activity in filtered)
        {
            foreach (var item in activity.Items)
            {
                var categoryName = item.CategorySnapshot;
                if (!categoryAccumulators.TryGetValue(categoryName, out var accumulator))
                {
                    accumulator = (0, new HashSet<Guid>());
                }

                accumulator.ActivityIds.Add(activity.Id);
                categoryAccumulators[categoryName] = (accumulator.ItemCount + 1, accumulator.ActivityIds);
            }
        }

        var distribution = categoryAccumulators
            .Select(entry => new CategoryDistributionItemDto(
                entry.Key,
                entry.Value.ItemCount,
                entry.Value.ActivityIds.Count))
            .OrderByDescending(item => item.ExerciseItemCount)
            .ThenBy(item => item.CategoryName, StringComparer.OrdinalIgnoreCase)
            .ToArray();

        return new ActivityStatsDto(
            from,
            to,
            totalActivities,
            totalExerciseItems,
            distribution);
    }
}
