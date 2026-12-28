using FitTrack.Application.Activities.Models;

namespace FitTrack.Application.Activities.Interfaces;

public interface IActivityService
{
    Task<IReadOnlyList<ActivityDto>> ListMyActivitiesAsync(
        ActivityFilterQuery query,
        CancellationToken cancellationToken = default);

    Task<ActivityDto> GetMyActivityByIdAsync(
        Guid activityId,
        CancellationToken cancellationToken = default);

    Task<ActivityDto> CreateActivityAsync(
        CreateActivityRequest request,
        CancellationToken cancellationToken = default);

    Task<ActivityDto> UpdateActivityAsync(
        Guid activityId,
        UpdateActivityRequest request,
        CancellationToken cancellationToken = default);

    Task DeleteActivityAsync(
        Guid activityId,
        CancellationToken cancellationToken = default);
}
