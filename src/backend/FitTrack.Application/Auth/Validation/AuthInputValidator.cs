using System.Net.Mail;
using FitTrack.Domain.Exceptions;

namespace FitTrack.Application.Auth.Validation;

public static class AuthInputValidator
{
    public const int MaxDisplayNameLength = 100;
    public const int MaxEmailLength = 256;
    public const int MinPasswordLength = 8;
    public const int MaxPasswordLength = 128;

    public static (string Email, string Password, string DisplayName) ValidateAndNormalizeRegister(
        string? email,
        string? password,
        string? displayName)
    {
        var errors = new Dictionary<string, List<string>>(StringComparer.Ordinal);

        var normalizedEmail = ValidateEmail(email, errors);
        var normalizedDisplayName = ValidateDisplayName(displayName, errors);
        ValidatePasswordForRegistration(password, errors);

        ThrowIfAnyErrors(errors);

        return (normalizedEmail, password!, normalizedDisplayName);
    }

    public static (string Email, string Password) ValidateAndNormalizeLogin(string? email, string? password)
    {
        var errors = new Dictionary<string, List<string>>(StringComparer.Ordinal);

        var normalizedEmail = ValidateEmail(email, errors);

        if (string.IsNullOrWhiteSpace(password))
        {
            AddError(errors, "password", "Parola alanı zorunludur.");
        }

        ThrowIfAnyErrors(errors);

        return (normalizedEmail, password!);
    }

    public static string ValidateAndNormalizeDisplayName(string? displayName)
    {
        var errors = new Dictionary<string, List<string>>(StringComparer.Ordinal);
        var normalizedDisplayName = ValidateDisplayName(displayName, errors);

        ThrowIfAnyErrors(errors);

        return normalizedDisplayName;
    }

    private static string ValidateEmail(string? email, IDictionary<string, List<string>> errors)
    {
        var trimmed = email?.Trim() ?? string.Empty;
        if (string.IsNullOrEmpty(trimmed))
        {
            AddError(errors, "email", "E-posta alanı zorunludur.");
            return string.Empty;
        }

        if (trimmed.Length > MaxEmailLength || !IsValidEmailFormat(trimmed))
        {
            AddError(errors, "email", "Geçerli bir e-posta adresi giriniz.");
            return string.Empty;
        }

        return trimmed.ToLowerInvariant();
    }

    private static string ValidateDisplayName(string? displayName, IDictionary<string, List<string>> errors)
    {
        var trimmed = displayName?.Trim() ?? string.Empty;
        if (trimmed.Length is < 1 or > MaxDisplayNameLength)
        {
            AddError(errors, "displayName", "Görünen ad 1 ile 100 karakter arasında olmalıdır.");
            return string.Empty;
        }

        return trimmed;
    }

    private static void ValidatePasswordForRegistration(string? password, IDictionary<string, List<string>> errors)
    {
        if (string.IsNullOrEmpty(password))
        {
            AddError(errors, "password", "Parola alanı zorunludur.");
            return;
        }

        if (password.Length < MinPasswordLength || password.Length > MaxPasswordLength)
        {
            AddError(errors, "password", "Parola en az 8, en fazla 128 karakter olmalıdır.");
        }

        if (!password.Any(char.IsLetter) || !password.Any(char.IsDigit))
        {
            AddError(errors, "password", "Parola en az bir harf ve bir rakam içermelidir.");
        }
    }

    private static bool IsValidEmailFormat(string email)
    {
        if (email.Contains(' ', StringComparison.Ordinal))
        {
            return false;
        }

        try
        {
            var parsed = new MailAddress(email);
            var atIndex = parsed.Address.IndexOf('@', StringComparison.Ordinal);
            return string.Equals(parsed.Address, email, StringComparison.OrdinalIgnoreCase)
                && atIndex > 0
                && parsed.Address.IndexOf('.', atIndex) > atIndex + 1;
        }
        catch (FormatException)
        {
            return false;
        }
    }

    private static void AddError(IDictionary<string, List<string>> errors, string field, string message)
    {
        if (!errors.TryGetValue(field, out var fieldErrors))
        {
            fieldErrors = [];
            errors[field] = fieldErrors;
        }

        fieldErrors.Add(message);
    }

    private static void ThrowIfAnyErrors(Dictionary<string, List<string>> errors)
    {
        if (errors.Count == 0)
        {
            return;
        }

        var readOnlyErrors = errors.ToDictionary(
            pair => pair.Key,
            pair => pair.Value.ToArray(),
            StringComparer.Ordinal);

        throw new DomainValidationException(readOnlyErrors);
    }
}
