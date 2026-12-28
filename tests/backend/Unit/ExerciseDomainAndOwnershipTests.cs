using FitTrack.Domain.Exceptions;
using FitTrack.Domain.Exercises;

namespace FitTrack.Tests.Unit;

public sealed class ExerciseDomainAndOwnershipTests
{
    [Fact]
    public void CategoryCreate_WithValidName_TrimsName()
    {
        var category = Category.Create("  Kuvvet Antrenmanı  ", id: 1);

        Assert.Equal(1, category.Id);
        Assert.Equal("Kuvvet Antrenmanı", category.Name);
    }

    [Theory]
    [InlineData("", 1, "name")]
    [InlineData("   ", 1, "name")]
    [InlineData("Kardiyo", -1, "id")]
    public void CategoryCreate_WithInvalidArguments_ThrowsDomainValidationException(
        string name,
        int id,
        string expectedField)
    {
        var exception = Assert.Throws<DomainValidationException>(() => Category.Create(name, id));

        Assert.True(exception.Errors.ContainsKey(expectedField));
    }

    [Fact]
    public void CreateShared_CreatesNonCustomExerciseAccessibleToAnyAuthenticatedUser()
    {
        var sharedExercise = Exercise.CreateShared(
            categoryId: 1,
            name: "  Şınav  ",
            description: "  Vücut ağırlığı üst gövde hareketi  ");

        Assert.NotEqual(Guid.Empty, sharedExercise.Id);
        Assert.Null(sharedExercise.OwnerId);
        Assert.False(sharedExercise.IsCustom);
        Assert.Equal("Şınav", sharedExercise.Name);
        Assert.Equal("Vücut ağırlığı üst gövde hareketi", sharedExercise.Description);

        Assert.True(sharedExercise.IsAccessibleBy(Guid.NewGuid()));
        Assert.True(sharedExercise.IsAccessibleBy(Guid.NewGuid()));
        Assert.False(sharedExercise.IsAccessibleBy(Guid.Empty));
    }

    [Fact]
    public void CreateCustom_RestrictsAccessStrictlyToOwner()
    {
        var ownerId = Guid.NewGuid();
        var anotherUserId = Guid.NewGuid();

        var customExercise = Exercise.CreateCustom(
            ownerId,
            categoryId: 2,
            name: "Özel Denge Egzersizi",
            description: "Kişisel denge rutini");

        Assert.Equal(ownerId, customExercise.OwnerId);
        Assert.True(customExercise.IsCustom);
        Assert.True(customExercise.IsAccessibleBy(ownerId));
        Assert.False(customExercise.IsAccessibleBy(anotherUserId));
        Assert.False(customExercise.IsAccessibleBy(Guid.Empty));
    }

    [Fact]
    public void CreateCustom_WithEmptyOwnerOrInvalidFields_ThrowsDomainValidationException()
    {
        Assert.Throws<DomainValidationException>(() =>
            Exercise.CreateCustom(Guid.Empty, categoryId: 1, name: "Geçerli Ad"));

        var fieldErrors = Assert.Throws<DomainValidationException>(() =>
            Exercise.CreateCustom(
                Guid.NewGuid(),
                categoryId: 0,
                name: "   ",
                description: new string('X', Exercise.MaxDescriptionLength + 1)));

        Assert.True(fieldErrors.Errors.ContainsKey("categoryId"));
        Assert.True(fieldErrors.Errors.ContainsKey("name"));
        Assert.True(fieldErrors.Errors.ContainsKey("description"));
    }
}
