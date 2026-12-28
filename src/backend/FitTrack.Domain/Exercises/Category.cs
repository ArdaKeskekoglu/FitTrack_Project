using FitTrack.Domain.Exceptions;

namespace FitTrack.Domain.Exercises;

public sealed class Category
{
    public const int MaxNameLength = 100;

    private Category()
    {
    }

    private Category(int id, string name)
    {
        Id = id;
        Name = name;
    }

    public int Id { get; private set; }

    public string Name { get; private set; } = string.Empty;

    public static Category Create(string? name, int id = 0)
    {
        if (id < 0)
        {
            throw new DomainValidationException("id", "Kategori kimliği negatif olamaz.");
        }

        var trimmedName = name?.Trim() ?? string.Empty;
        if (trimmedName.Length is < 1 or > MaxNameLength)
        {
            throw new DomainValidationException(
                "name",
                "Kategori adı 1 ile 100 karakter arasında olmalıdır.");
        }

        return new Category(id, trimmedName);
    }
}
