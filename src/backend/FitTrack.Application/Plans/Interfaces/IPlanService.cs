using FitTrack.Application.Plans.Models;

namespace FitTrack.Application.Plans.Interfaces;

public interface IPlanService
{
    Task<IReadOnlyList<PlanDto>> ListMyPlansAsync(
        PlanFilterQuery query,
        CancellationToken cancellationToken = default);

    Task<PlanDto> CreatePlanAsync(
        CreatePlanRequest request,
        CancellationToken cancellationToken = default);

    Task<PlanDto> CancelPlanAsync(
        Guid planId,
        CancellationToken cancellationToken = default);
}
