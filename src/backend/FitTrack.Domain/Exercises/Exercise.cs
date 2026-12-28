using FitTrack.Domain.Exceptions;

namespace FitTrack.Domain.Exercises;

public sealed class Exercise
{
    public const int MaxNameLength = 100;
    public const int MaxDescriptionLength = 500;

    private Exercise()
    {
    }

    private Exercise(
        Guid id,
        int categoryId,
        Guid? ownerId,
        string name,
        string description)
    {
        Id = id;
        CategoryId = categoryId;
        OwnerId = ownerId;
        Name = name;
        Description = description;
    }

    public Guid Id { get; private set; }

    public int CategoryId { get; private set; }

    public Category? Category { get; private set; }

    public Guid? OwnerId { get; private set; }

    public string Name { get; private set; } = string.Empty;

    public string Description { get; private set; } = string.Empty;

    public bool IsCustom => OwnerId.HasValue;

    public static Exercise CreateShared(
        int categoryId,
        string? name,
        string? description = null,
        Guid? id = null)
    {
        var (validatedName, validatedDescription) = ValidateCommon(categoryId, name, description);
        var resolvedId = ResolveId(id);

        return new Exercise(
            resolvedId,
            categoryId,
            ownerId: null,
            validatedName,
            validatedDescription);
    }

    public static Exercise CreateCustom(
        Guid ownerId,
        int categoryId,
        string? name,
        string? description = null,
        Guid? id = null)
    {
        if (ownerId == Guid.Empty)
        {
            throw new DomainValidationException(
                "ownerId",
                "Özel egzersiz oluşturmak için geçerli bir kullanıcı oturumu gereklidir.");
        }

        var (validatedName, validatedDescription) = ValidateCommon(categoryId, name, description);
        var resolvedId = ResolveId(id);

        return new Exercise(
            resolvedId,
            categoryId,
            ownerId,
            validatedName,
            validatedDescription);
    }

    public bool IsAccessibleBy(Guid userId)
    {
        return userId != Guid.Empty && (!OwnerId.HasValue || OwnerId.Value == userId);
    }

    private static (string Name, string Description) ValidateCommon(
        int categoryId,
        string? name,
        string? description)
    {
        var errors = new Dictionary<string, string[]>(StringComparer.Ordinal);

        if (categoryId <= 0)
        {
            errors["categoryId"] = ["Geçerli bir egzersiz kategorisi seçilmelidir."];
        }

        var trimmedName = name?.Trim() ?? string.Empty;
        if (trimmedName.Length is < 1 or > MaxNameLength)
        {
            errors["name"] = ["Egzersiz adı 1 ile 100 karakter arasında olmalıdır."];
        }

        var trimmedDescription = description?.Trim() ?? string.Empty;
        if (trimmedDescription.Length > MaxDescriptionLength)
        {
            errors["description"] = ["Egzersiz açıklaması en fazla 500 karakter olabilir."];
        }

        if (errors.Count > 0)
        {
            throw new DomainValidationException(errors);
        }

        return (trimmedName, trimmedDescription);
    }

    private static Guid ResolveId(Guid? id)
    {
        if (id.HasValue && id.Value == Guid.Empty)
        {
            throw new DomainValidationException("id", "Egzersiz kimliği boş GUID olamaz.");
        }

        return id ?? Guid.NewGuid();
    }
}
