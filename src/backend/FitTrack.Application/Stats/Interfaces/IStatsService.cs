using FitTrack.Application.Stats.Models;

namespace FitTrack.Application.Stats.Interfaces;

public interface IStatsService
{
    Task<ActivityStatsDto> GetMyStatsAsync(
        StatsFilterQuery query,
        CancellationToken cancellationToken = default);
}
