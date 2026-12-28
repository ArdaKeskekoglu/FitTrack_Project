namespace FitTrack.Domain.Exceptions;

public sealed class DomainValidationException : DomainException
{
    public DomainValidationException(string message)
        : base(message)
    {
        Errors = new Dictionary<string, string[]>(StringComparer.Ordinal);
    }

    public DomainValidationException(string field, string error, string? message = null)
        : base(message ?? error)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(field);
        ArgumentException.ThrowIfNullOrWhiteSpace(error);

        Errors = new Dictionary<string, string[]>(StringComparer.Ordinal)
        {
            [field] = [error]
        };
    }

    public DomainValidationException(
        IReadOnlyDictionary<string, string[]> errors,
        string message = "Girilen veriler doğrulama kurallarını sağlamıyor.")
        : base(message)
    {
        ArgumentNullException.ThrowIfNull(errors);
        Errors = errors;
    }

    public IReadOnlyDictionary<string, string[]> Errors { get; }
}
