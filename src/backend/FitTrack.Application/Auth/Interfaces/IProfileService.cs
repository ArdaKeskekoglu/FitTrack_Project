using FitTrack.Application.Auth.Models;

namespace FitTrack.Application.Auth.Interfaces;

public interface IProfileService
{
    Task<UserProfileDto> GetCurrentProfileAsync(
        CancellationToken cancellationToken = default);

    Task<UserProfileDto> UpdateCurrentProfileAsync(
        UpdateProfileRequest request,
        CancellationToken cancellationToken = default);
}
