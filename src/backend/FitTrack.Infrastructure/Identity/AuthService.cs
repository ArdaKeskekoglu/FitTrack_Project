using FitTrack.Application.Auth.Interfaces;
using FitTrack.Application.Auth.Models;
using FitTrack.Application.Auth.Validation;
using FitTrack.Domain.Exceptions;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace FitTrack.Infrastructure.Identity;

public sealed class AuthService : IAuthService
{
    private const string DuplicateEmailMessage = "Bu e-posta adresi ile kayıtlı bir hesap zaten mevcut.";
    private const string InvalidCredentialsMessage = "E-posta adresi veya parola hatalı.";

    private readonly IJwtTokenGenerator _jwtTokenGenerator;
    private readonly TimeProvider _timeProvider;
    private readonly UserManager<ApplicationUser> _userManager;

    public AuthService(
        UserManager<ApplicationUser> userManager,
        IJwtTokenGenerator jwtTokenGenerator,
        TimeProvider timeProvider)
    {
        _userManager = userManager;
        _jwtTokenGenerator = jwtTokenGenerator;
        _timeProvider = timeProvider;
    }

    public async Task<AuthResponse> RegisterAsync(
        RegisterRequest request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        var (normalizedEmail, validatedPassword, normalizedDisplayName) = AuthInputValidator.ValidateAndNormalizeRegister(
            request.Email,
            request.Password,
            request.DisplayName);

        var existingUser = await _userManager.FindByEmailAsync(normalizedEmail);
        if (existingUser is not null)
        {
            throw new ResourceConflictException(DuplicateEmailMessage);
        }

        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            UserName = normalizedEmail,
            Email = normalizedEmail,
            DisplayName = normalizedDisplayName,
            CreatedAtUtc = _timeProvider.GetUtcNow()
        };

        IdentityResult result;
        try
        {
            result = await _userManager.CreateAsync(user, validatedPassword);
        }
        catch (DbUpdateException)
        {
            throw new ResourceConflictException(DuplicateEmailMessage);
        }

        if (!result.Succeeded)
        {
            if (result.Errors.Any(error =>
                    error.Code is "DuplicateEmail" or "DuplicateUserName"))
            {
                throw new ResourceConflictException(DuplicateEmailMessage);
            }

            var errors = new Dictionary<string, string[]>(StringComparer.Ordinal)
            {
                ["account"] = result.Errors.Select(error => error.Description).ToArray()
            };
            throw new DomainValidationException(errors);
        }

        return CreateAuthResponse(user);
    }

    public async Task<AuthResponse> LoginAsync(
        LoginRequest request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        var (normalizedEmail, validatedPassword) = AuthInputValidator.ValidateAndNormalizeLogin(
            request.Email,
            request.Password);

        var user = await _userManager.FindByEmailAsync(normalizedEmail);
        if (user is null || !await _userManager.CheckPasswordAsync(user, validatedPassword))
        {
            throw new UnauthorizedDomainException(InvalidCredentialsMessage);
        }

        return CreateAuthResponse(user);
    }

    private AuthResponse CreateAuthResponse(ApplicationUser user)
    {
        var (accessToken, expiresAtUtc) = _jwtTokenGenerator.GenerateToken(user);
        var profile = new UserProfileDto(user.Id, user.Email ?? string.Empty, user.DisplayName);
        return new AuthResponse(accessToken, expiresAtUtc, profile);
    }
}
