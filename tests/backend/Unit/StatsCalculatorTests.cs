using FitTrack.Application.Stats;
using FitTrack.Domain.Activities;
using FitTrack.Domain.Exceptions;

namespace FitTrack.Tests.Unit;

public sealed class StatsCalculatorTests
{
    private static readonly DateTimeOffset FixedNow = new(2026, 12, 28, 12, 0, 0, TimeSpan.Zero);
    private static readonly DateOnly Today = new(2026, 12, 28);

    [Fact]
    public void Calculate_FiltersInclusiveDateRange_AndAggregatesCategoryDistribution_T05()
    {
        var userId = Guid.NewGuid();

        var day1 = Today.AddDays(-6);
        var day2 = Today.AddDays(-3);
        var day3 = Today;

        var activityOutsideRange = Activity.Create(
            userId,
            null,
            day1,
            Today,
            "Eski Gün",
            null,
            [new ActivityItemSnapshotInput(Guid.NewGuid(), "Koşu Bandı", "Kardiyo", null, null)],
            FixedNow);

        var activityStartBoundary = Activity.Create(
            userId,
            null,
            day2,
            Today,
            "Başlangıç Sınırı",
            null,
            [
                new ActivityItemSnapshotInput(Guid.NewGuid(), "Squat", "Kuvvet", 3, 10),
                new ActivityItemSnapshotInput(Guid.NewGuid(), "Bench Press", "Kuvvet", 3, 8),
                new ActivityItemSnapshotInput(Guid.NewGuid(), "Plank", "Denge ve Merkez", 3, null)
            ],
            FixedNow);

        var activityEndBoundary = Activity.Create(
            userId,
            null,
            day3,
            Today,
            "Bitiş Sınırı",
            null,
            [
                new ActivityItemSnapshotInput(Guid.NewGuid(), "Deadlift", "Kuvvet", 4, 6),
                new ActivityItemSnapshotInput(Guid.NewGuid(), "Koşu Bandı", "Kardiyo", null, null)
            ],
            FixedNow);

        var result = StatsCalculator.Calculate(
            [activityOutsideRange, activityStartBoundary, activityEndBoundary],
            from: day2,
            to: day3);

        Assert.Equal(day2, result.From);
        Assert.Equal(day3, result.To);
        Assert.Equal(2, result.TotalActivities);
        Assert.Equal(5, result.TotalExerciseItems);
        Assert.Equal(3, result.CategoryDistribution.Count);

        var strength = result.CategoryDistribution[0];
        Assert.Equal("Kuvvet", strength.CategoryName);
        Assert.Equal(3, strength.ExerciseItemCount);
        Assert.Equal(2, strength.ActivityCount);

        Assert.Contains(result.CategoryDistribution, item =>
            item.CategoryName == "Denge ve Merkez"
            && item.ExerciseItemCount == 1
            && item.ActivityCount == 1);

        Assert.Contains(result.CategoryDistribution, item =>
            item.CategoryName == "Kardiyo"
            && item.ExerciseItemCount == 1
            && item.ActivityCount == 1);
    }

    [Fact]
    public void Calculate_WhenNoActivitiesMatch_ReturnsZeroCountsAndEmptyDistribution()
    {
        var result = StatsCalculator.Calculate([], from: Today.AddDays(-7), to: Today);

        Assert.Equal(0, result.TotalActivities);
        Assert.Equal(0, result.TotalExerciseItems);
        Assert.Empty(result.CategoryDistribution);
    }

    [Fact]
    public void Calculate_WhenFromIsAfterTo_ThrowsValidationException()
    {
        var exception = Assert.Throws<DomainValidationException>(() =>
            StatsCalculator.Calculate([], from: Today, to: Today.AddDays(-1)));

        Assert.True(exception.Errors.ContainsKey("from"));
    }
}
