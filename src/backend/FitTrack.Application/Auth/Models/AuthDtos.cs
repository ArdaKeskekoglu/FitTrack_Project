namespace FitTrack.Application.Auth.Models;

public sealed record RegisterRequest(
    string? Email,
    string? Password,
    string? DisplayName);

public sealed record LoginRequest(
    string? Email,
    string? Password);

public sealed record UpdateProfileRequest(
    string? DisplayName);

public sealed record UserProfileDto(
    Guid Id,
    string Email,
    string DisplayName);

public sealed record AuthResponse(
    string AccessToken,
    DateTimeOffset ExpiresAtUtc,
    UserProfileDto User);
