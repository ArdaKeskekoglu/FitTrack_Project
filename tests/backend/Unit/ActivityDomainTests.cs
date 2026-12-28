using FitTrack.Domain.Activities;
using FitTrack.Domain.Exceptions;

namespace FitTrack.Tests.Unit;

public sealed class ActivityDomainTests
{
    private static readonly DateTimeOffset FixedNow = new(2026, 12, 28, 12, 0, 0, TimeSpan.Zero);
    private static readonly DateOnly Today = new(2026, 12, 28);

    [Fact]
    public void Create_WithFutureActivityDate_ThrowsValidationException_T03()
    {
        var item = new ActivityItemSnapshotInput(
            Guid.NewGuid(),
            "Squat",
            "Kuvvet",
            Sets: 3,
            Repetitions: 10);

        var exception = Assert.Throws<DomainValidationException>(() =>
            Activity.Create(
                Guid.NewGuid(),
                planId: null,
                activityDate: Today.AddDays(1),
                today: Today,
                titleSnapshot: "Gelecek Aktivite",
                notes: null,
                items: [item],
                nowUtc: FixedNow));

        Assert.True(exception.Errors.ContainsKey("activityDate"));
    }

    [Fact]
    public void Create_WithOptionalNullSetsAndReps_Succeeds()
    {
        var item = new ActivityItemSnapshotInput(
            Guid.NewGuid(),
            "Koşu Bandı",
            "Kardiyo",
            Sets: null,
            Repetitions: null);

        var activity = Activity.Create(
            Guid.NewGuid(),
            planId: null,
            activityDate: Today,
            today: Today,
            titleSnapshot: "  Sabah Koşusu  ",
            notes: "  Rahat tempo  ",
            items: [item],
            nowUtc: FixedNow);

        Assert.Equal("Sabah Koşusu", activity.TitleSnapshot);
        Assert.Equal("Rahat tempo", activity.Notes);
        var savedItem = Assert.Single(activity.Items);
        Assert.Null(savedItem.Sets);
        Assert.Null(savedItem.Repetitions);
        Assert.Equal(1, savedItem.SortOrder);
    }

    [Theory]
    [InlineData(0, 10)]
    [InlineData(-1, 10)]
    [InlineData(3, 0)]
    [InlineData(3, -5)]
    public void ActivityItemCreate_WithNonPositiveSetsOrReps_ThrowsValidationException(
        int? sets,
        int? reps)
    {
        var input = new ActivityItemSnapshotInput(
            Guid.NewGuid(),
            "Plank",
            "Denge ve Merkez",
            sets,
            reps);

        Assert.Throws<DomainValidationException>(() =>
            ActivityItem.Create(Guid.NewGuid(), input, sortOrder: 1));
    }

    [Fact]
    public void Create_WithBlankTitleOrEmptyItems_ThrowsValidationException()
    {
        var exception = Assert.Throws<DomainValidationException>(() =>
            Activity.Create(
                Guid.NewGuid(),
                planId: null,
                activityDate: Today,
                today: Today,
                titleSnapshot: "   ",
                notes: new string('a', Activity.MaxNotesLength + 1),
                items: [],
                nowUtc: FixedNow));

        Assert.True(exception.Errors.ContainsKey("title"));
        Assert.True(exception.Errors.ContainsKey("notes"));
        Assert.True(exception.Errors.ContainsKey("items"));
    }
}
