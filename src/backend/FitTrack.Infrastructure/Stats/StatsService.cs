using FitTrack.Application.Common.Security;
using FitTrack.Application.Stats;
using FitTrack.Application.Stats.Interfaces;
using FitTrack.Application.Stats.Models;
using FitTrack.Domain.Exceptions;
using FitTrack.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace FitTrack.Infrastructure.Stats;

public sealed class StatsService : IStatsService
{
    private readonly FitTrackDbContext _dbContext;
    private readonly ICurrentUser _currentUser;

    public StatsService(
        FitTrackDbContext dbContext,
        ICurrentUser currentUser)
    {
        _dbContext = dbContext;
        _currentUser = currentUser;
    }

    public async Task<ActivityStatsDto> GetMyStatsAsync(
        StatsFilterQuery query,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(query);
        var userId = _currentUser.GetRequiredUserId();

        if (query.From.HasValue && query.To.HasValue && query.From.Value > query.To.Value)
        {
            throw new DomainValidationException(
                "from",
                "Başlangıç tarihi bitiş tarihinden büyük olamaz.");
        }

        var activitiesQuery = _dbContext.Activities
            .AsNoTracking()
            .Include(activity => activity.Items)
            .Where(activity => activity.UserId == userId);

        if (query.From.HasValue)
        {
            var fromDate = query.From.Value;
            activitiesQuery = activitiesQuery.Where(activity => activity.ActivityDate >= fromDate);
        }

        if (query.To.HasValue)
        {
            var toDate = query.To.Value;
            activitiesQuery = activitiesQuery.Where(activity => activity.ActivityDate <= toDate);
        }

        var activities = await activitiesQuery.ToListAsync(cancellationToken);

        return StatsCalculator.Calculate(activities, query.From, query.To);
    }
}
