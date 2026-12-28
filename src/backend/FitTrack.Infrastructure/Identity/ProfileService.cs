using FitTrack.Application.Auth.Interfaces;
using FitTrack.Application.Auth.Models;
using FitTrack.Application.Auth.Validation;
using FitTrack.Application.Common.Security;
using FitTrack.Domain.Exceptions;
using Microsoft.AspNetCore.Identity;

namespace FitTrack.Infrastructure.Identity;

public sealed class ProfileService : IProfileService
{
    private readonly ICurrentUser _currentUser;
    private readonly UserManager<ApplicationUser> _userManager;

    public ProfileService(
        ICurrentUser currentUser,
        UserManager<ApplicationUser> userManager)
    {
        _currentUser = currentUser;
        _userManager = userManager;
    }

    public async Task<UserProfileDto> GetCurrentProfileAsync(
        CancellationToken cancellationToken = default)
    {
        var user = await GetAuthenticatedUserAsync();
        return new UserProfileDto(user.Id, user.Email ?? string.Empty, user.DisplayName);
    }

    public async Task<UserProfileDto> UpdateCurrentProfileAsync(
        UpdateProfileRequest request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        var normalizedDisplayName = AuthInputValidator.ValidateAndNormalizeDisplayName(request.DisplayName);
        var user = await GetAuthenticatedUserAsync();

        user.DisplayName = normalizedDisplayName;
        var result = await _userManager.UpdateAsync(user);
        if (!result.Succeeded)
        {
            throw new DomainValidationException(
                "displayName",
                "Profil bilgileri güncellenemedi.");
        }

        return new UserProfileDto(user.Id, user.Email ?? string.Empty, user.DisplayName);
    }

    private async Task<ApplicationUser> GetAuthenticatedUserAsync()
    {
        var userId = _currentUser.GetRequiredUserId();
        var user = await _userManager.FindByIdAsync(userId.ToString());
        return user ?? throw new UnauthorizedDomainException("Oturum sahibine ait kullanıcı kaydı bulunamadı.");
    }
}
