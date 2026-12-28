using FitTrack.Domain.Exceptions;

namespace FitTrack.Domain.Activities;

public sealed class Activity
{
    public const int MaxTitleLength = 120;
    public const int MaxNotesLength = 1000;

    private readonly List<ActivityItem> _items = [];

    private Activity()
    {
    }

    private Activity(
        Guid id,
        Guid userId,
        Guid? planId,
        DateOnly activityDate,
        string titleSnapshot,
        string notes,
        DateTimeOffset createdAtUtc)
    {
        Id = id;
        UserId = userId;
        PlanId = planId;
        ActivityDate = activityDate;
        TitleSnapshot = titleSnapshot;
        Notes = notes;
        CreatedAtUtc = createdAtUtc;
        UpdatedAtUtc = createdAtUtc;
    }

    public Guid Id { get; private set; }

    public Guid UserId { get; private set; }

    public Guid? PlanId { get; private set; }

    public DateOnly ActivityDate { get; private set; }

    public string TitleSnapshot { get; private set; } = string.Empty;

    public string Notes { get; private set; } = string.Empty;

    public DateTimeOffset CreatedAtUtc { get; private set; }

    public DateTimeOffset UpdatedAtUtc { get; private set; }

    public IReadOnlyCollection<ActivityItem> Items => _items.AsReadOnly();

    public static Activity Create(
        Guid userId,
        Guid? planId,
        DateOnly activityDate,
        DateOnly today,
        string? titleSnapshot,
        string? notes,
        IReadOnlyCollection<ActivityItemSnapshotInput> items,
        DateTimeOffset nowUtc,
        Guid? id = null)
    {
        if (userId == Guid.Empty)
        {
            throw new UnauthorizedDomainException();
        }

        var (validatedTitle, validatedNotes) = ValidateCommon(
            planId,
            activityDate,
            today,
            titleSnapshot,
            notes,
            items,
            id);

        var activityId = id ?? Guid.NewGuid();
        var activity = new Activity(
            activityId,
            userId,
            planId,
            activityDate,
            validatedTitle,
            validatedNotes,
            nowUtc);

        activity.SetItems(items);
        return activity;
    }

    public void Update(
        DateOnly activityDate,
        DateOnly today,
        string? titleSnapshot,
        string? notes,
        IReadOnlyCollection<ActivityItemSnapshotInput> items,
        DateTimeOffset nowUtc)
    {
        var (validatedTitle, validatedNotes) = ValidateCommon(
            PlanId,
            activityDate,
            today,
            titleSnapshot,
            notes,
            items,
            Id);

        ActivityDate = activityDate;
        TitleSnapshot = validatedTitle;
        Notes = validatedNotes;
        UpdatedAtUtc = nowUtc;

        SetItems(items);
    }

    private void SetItems(IReadOnlyCollection<ActivityItemSnapshotInput> items)
    {
        _items.Clear();

        var sortOrder = 1;
        foreach (var itemInput in items)
        {
            _items.Add(ActivityItem.Create(Id, itemInput, sortOrder));
            sortOrder++;
        }
    }

    private static (string Title, string Notes) ValidateCommon(
        Guid? planId,
        DateOnly activityDate,
        DateOnly today,
        string? titleSnapshot,
        string? notes,
        IReadOnlyCollection<ActivityItemSnapshotInput>? items,
        Guid? id)
    {
        var errors = new Dictionary<string, string[]>(StringComparer.Ordinal);

        if (planId.HasValue && planId.Value == Guid.Empty)
        {
            errors["planId"] = ["Plan kimliği boş GUID olamaz."];
        }

        if (activityDate == default)
        {
            errors["activityDate"] = ["Geçerli bir aktivite tarihi girilmelidir."];
        }
        else if (activityDate > today)
        {
            errors["activityDate"] = ["Gerçekleşen aktivite tarihi gelecekte olamaz."];
        }

        var trimmedTitle = titleSnapshot?.Trim() ?? string.Empty;
        if (trimmedTitle.Length is < 1 or > MaxTitleLength)
        {
            errors["title"] = ["Aktivite başlığı 1 ile 120 karakter arasında olmalıdır."];
        }

        var trimmedNotes = notes?.Trim() ?? string.Empty;
        if (trimmedNotes.Length > MaxNotesLength)
        {
            errors["notes"] = ["Aktivite notu en fazla 1000 karakter olabilir."];
        }

        if (items is null || items.Count == 0)
        {
            errors["items"] = ["En az bir tamamlanan egzersiz eklenmelidir."];
        }

        if (id.HasValue && id.Value == Guid.Empty)
        {
            errors["id"] = ["Aktivite kimliği boş GUID olamaz."];
        }

        if (errors.Count > 0)
        {
            throw new DomainValidationException(errors);
        }

        return (trimmedTitle, trimmedNotes);
    }
}
