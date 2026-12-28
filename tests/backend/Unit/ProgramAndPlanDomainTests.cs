using FitTrack.Domain.Exceptions;
using FitTrack.Domain.Plans;
using FitTrack.Domain.Programs;

namespace FitTrack.Tests.Unit;

public sealed class ProgramAndPlanDomainTests
{
    private static readonly DateTimeOffset SampleNow = new(2026, 12, 28, 12, 0, 0, TimeSpan.Zero);

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void CreateProgram_WithBlankName_ThrowsValidationException_T01(string? invalidName)
    {
        var exception = Assert.Throws<DomainValidationException>(() =>
            TrainingProgram.Create(Guid.NewGuid(), invalidName, [Guid.NewGuid()], SampleNow));

        Assert.True(exception.Errors.ContainsKey("name"));
    }

    [Fact]
    public void CreateProgram_WithNameExceeding100Chars_ThrowsValidationException_T01()
    {
        var tooLongName = new string('P', TrainingProgram.MaxNameLength + 1);

        var exception = Assert.Throws<DomainValidationException>(() =>
            TrainingProgram.Create(Guid.NewGuid(), tooLongName, [Guid.NewGuid()], SampleNow));

        Assert.True(exception.Errors.ContainsKey("name"));
    }

    [Fact]
    public void CreateProgram_WithEmptyOrDuplicateExerciseList_ThrowsValidationException_T02()
    {
        var emptyListEx = Assert.Throws<DomainValidationException>(() =>
            TrainingProgram.Create(Guid.NewGuid(), "Üst Gövde", [], SampleNow));
        Assert.True(emptyListEx.Errors.ContainsKey("exerciseIds"));

        var duplicateId = Guid.NewGuid();
        var duplicateEx = Assert.Throws<DomainValidationException>(() =>
            TrainingProgram.Create(
                Guid.NewGuid(),
                "Üst Gövde",
                [duplicateId, Guid.NewGuid(), duplicateId],
                SampleNow));
        Assert.True(duplicateEx.Errors.ContainsKey("exerciseIds"));
    }

    [Fact]
    public void CreateUpdateAndArchiveProgram_MaintainsExactSortOrderAndSoftDeleteState()
    {
        var ex1 = Guid.NewGuid();
        var ex2 = Guid.NewGuid();
        var ex3 = Guid.NewGuid();

        var program = TrainingProgram.Create(
            Guid.NewGuid(),
            "  İtiş Günü  ",
            [ex2, ex1],
            SampleNow);

        Assert.Equal("İtiş Günü", program.Name);
        Assert.False(program.IsArchived);
        Assert.Collection(
            program.Exercises.OrderBy(item => item.SortOrder),
            first =>
            {
                Assert.Equal(ex2, first.ExerciseId);
                Assert.Equal(1, first.SortOrder);
            },
            second =>
            {
                Assert.Equal(ex1, second.ExerciseId);
                Assert.Equal(2, second.SortOrder);
            });

        var updateTime = SampleNow.AddMinutes(10);
        program.Update("  Güncel İtiş Günü  ", [ex1, ex3], updateTime);

        Assert.Equal("Güncel İtiş Günü", program.Name);
        Assert.Equal(updateTime, program.UpdatedAtUtc);
        Assert.Collection(
            program.Exercises.OrderBy(item => item.SortOrder),
            first =>
            {
                Assert.Equal(ex1, first.ExerciseId);
                Assert.Equal(1, first.SortOrder);
            },
            second =>
            {
                Assert.Equal(ex3, second.ExerciseId);
                Assert.Equal(2, second.SortOrder);
            });

        var archiveTime = updateTime.AddMinutes(5);
        program.Archive(archiveTime);

        Assert.True(program.IsArchived);
        Assert.Throws<ResourceNotFoundException>(() => program.Archive(archiveTime));
        Assert.Throws<ResourceNotFoundException>(() =>
            program.Update("Tekrar Düzenle", [ex1], archiveTime));
    }

    [Fact]
    public void PlanStateTransitions_EnforceValidLifecycle_T04()
    {
        var plan = Plan.Create(Guid.NewGuid(), Guid.NewGuid(), new DateOnly(2026, 12, 30));
        Assert.Equal(PlanStatus.Planned, plan.Status);

        plan.MarkCompleted();
        Assert.Equal(PlanStatus.Completed, plan.Status);

        Assert.Throws<ResourceConflictException>(() => plan.MarkCompleted());
        Assert.Throws<ResourceConflictException>(() => plan.Cancel());

        plan.ReopenAsPlanned();
        Assert.Equal(PlanStatus.Planned, plan.Status);

        plan.Cancel();
        Assert.Equal(PlanStatus.Cancelled, plan.Status);

        Assert.Throws<ResourceConflictException>(() => plan.Cancel());
        Assert.Throws<ResourceConflictException>(() => plan.MarkCompleted());
    }
}
