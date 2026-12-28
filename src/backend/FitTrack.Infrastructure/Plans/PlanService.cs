using FitTrack.Application.Common.Security;
using FitTrack.Application.Plans.Interfaces;
using FitTrack.Application.Plans.Models;
using FitTrack.Domain.Exceptions;
using FitTrack.Domain.Plans;
using FitTrack.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace FitTrack.Infrastructure.Plans;

public sealed class PlanService : IPlanService
{
    private const string ProgramNotFoundMessage = "Seçilen program bulunamadı.";
    private const string PlanNotFoundMessage = "İstenen plan bulunamadı.";

    private readonly FitTrackDbContext _dbContext;
    private readonly ICurrentUser _currentUser;

    public PlanService(
        FitTrackDbContext dbContext,
        ICurrentUser currentUser)
    {
        _dbContext = dbContext;
        _currentUser = currentUser;
    }

    public async Task<IReadOnlyList<PlanDto>> ListMyPlansAsync(
        PlanFilterQuery query,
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

        var plansQuery = _dbContext.Plans
            .AsNoTracking()
            .Include(plan => plan.Program)
            .Where(plan => plan.UserId == userId);

        if (query.From.HasValue)
        {
            var fromDate = query.From.Value;
            plansQuery = plansQuery.Where(plan => plan.PlannedDate >= fromDate);
        }

        if (query.To.HasValue)
        {
            var toDate = query.To.Value;
            plansQuery = plansQuery.Where(plan => plan.PlannedDate <= toDate);
        }

        var plans = await plansQuery
            .OrderBy(plan => plan.PlannedDate)
            .ThenBy(plan => plan.Id)
            .ToListAsync(cancellationToken);

        return plans.Select(MapToDto).ToArray();
    }

    public async Task<PlanDto> CreatePlanAsync(
        CreatePlanRequest request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        var userId = _currentUser.GetRequiredUserId();

        var errors = new Dictionary<string, string[]>(StringComparer.Ordinal);
        if (!request.ProgramId.HasValue || request.ProgramId.Value == Guid.Empty)
        {
            errors["programId"] = ["Geçerli bir program seçilmelidir."];
        }

        if (!request.PlannedDate.HasValue || request.PlannedDate.Value == default)
        {
            errors["plannedDate"] = ["Geçerli bir plan tarihi girilmelidir."];
        }

        if (errors.Count > 0)
        {
            throw new DomainValidationException(errors);
        }

        var programId = request.ProgramId!.Value;
        var plannedDate = request.PlannedDate!.Value;

        var program = await _dbContext.Programs
            .AsNoTracking()
            .SingleOrDefaultAsync(
                item => item.Id == programId && item.UserId == userId && !item.IsArchived,
                cancellationToken);

        if (program is null)
        {
            throw new ResourceNotFoundException(ProgramNotFoundMessage);
        }

        var plan = Plan.Create(userId, programId, plannedDate);
        _dbContext.Plans.Add(plan);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return new PlanDto(
            plan.Id,
            plan.ProgramId,
            program.Name,
            plan.PlannedDate,
            plan.Status.ToString());
    }

    public async Task<PlanDto> CancelPlanAsync(
        Guid planId,
        CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.GetRequiredUserId();

        var plan = await _dbContext.Plans
            .Include(item => item.Program)
            .SingleOrDefaultAsync(
                item => item.Id == planId && item.UserId == userId,
                cancellationToken);

        if (plan is null)
        {
            throw new ResourceNotFoundException(PlanNotFoundMessage);
        }

        plan.Cancel();
        await _dbContext.SaveChangesAsync(cancellationToken);

        return MapToDto(plan);
    }

    private static PlanDto MapToDto(Plan plan)
    {
        return new PlanDto(
            plan.Id,
            plan.ProgramId,
            plan.Program?.Name ?? string.Empty,
            plan.PlannedDate,
            plan.Status.ToString());
    }
}
