using FitTrack.Domain.Exceptions;

namespace FitTrack.Domain.Activities;

public sealed record ActivityItemSnapshotInput(
    Guid ExerciseId,
    string ExerciseNameSnapshot,
    string CategorySnapshot,
    int? Sets,
    int? Repetitions);

public sealed class ActivityItem
{
    public const int MaxSnapshotLength = 100;

    private ActivityItem()
    {
    }

    private ActivityItem(
        Guid id,
        Guid activityId,
        Guid exerciseId,
        string exerciseNameSnapshot,
        string categorySnapshot,
        int? sets,
        int? repetitions,
        int sortOrder)
    {
        Id = id;
        ActivityId = activityId;
        ExerciseId = exerciseId;
        ExerciseNameSnapshot = exerciseNameSnapshot;
        CategorySnapshot = categorySnapshot;
        Sets = sets;
        Repetitions = repetitions;
        SortOrder = sortOrder;
    }

    public Guid Id { get; private set; }

    public Guid ActivityId { get; private set; }

    public Guid ExerciseId { get; private set; }

    public string ExerciseNameSnapshot { get; private set; } = string.Empty;

    public string CategorySnapshot { get; private set; } = string.Empty;

    public int? Sets { get; private set; }

    public int? Repetitions { get; private set; }

    public int SortOrder { get; private set; }

    public static ActivityItem Create(
        Guid activityId,
        ActivityItemSnapshotInput input,
        int sortOrder,
        Guid? id = null)
    {
        ArgumentNullException.ThrowIfNull(input);

        var errors = new Dictionary<string, string[]>(StringComparer.Ordinal);

        if (activityId == Guid.Empty)
        {
            errors["activityId"] = ["Geçerli bir aktivite kimliği gereklidir."];
        }

        if (input.ExerciseId == Guid.Empty)
        {
            errors["exerciseId"] = ["Geçerli bir egzersiz seçilmelidir."];
        }

        var trimmedExerciseName = input.ExerciseNameSnapshot?.Trim() ?? string.Empty;
        if (trimmedExerciseName.Length is < 1 or > MaxSnapshotLength)
        {
            errors["exerciseNameSnapshot"] = ["Egzersiz adı 1 ile 100 karakter arasında olmalıdır."];
        }

        var trimmedCategoryName = input.CategorySnapshot?.Trim() ?? string.Empty;
        if (trimmedCategoryName.Length is < 1 or > MaxSnapshotLength)
        {
            errors["categorySnapshot"] = ["Kategori adı 1 ile 100 karakter arasında olmalıdır."];
        }

        if (input.Sets.HasValue && input.Sets.Value <= 0)
        {
            errors["sets"] = ["Set sayısı girildiyse pozitif tam sayı olmalıdır."];
        }

        if (input.Repetitions.HasValue && input.Repetitions.Value <= 0)
        {
            errors["repetitions"] = ["Tekrar sayısı girildiyse pozitif tam sayı olmalıdır."];
        }

        if (sortOrder <= 0)
        {
            errors["sortOrder"] = ["Sıra numarası pozitif olmalıdır."];
        }

        if (id.HasValue && id.Value == Guid.Empty)
        {
            errors["id"] = ["Aktivite öğesi kimliği boş GUID olamaz."];
        }

        if (errors.Count > 0)
        {
            throw new DomainValidationException(errors);
        }

        return new ActivityItem(
            id ?? Guid.NewGuid(),
            activityId,
            input.ExerciseId,
            trimmedExerciseName,
            trimmedCategoryName,
            input.Sets,
            input.Repetitions,
            sortOrder);
    }
}
