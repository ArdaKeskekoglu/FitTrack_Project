namespace FitTrack.Application.Plans.Models;

public sealed record PlanDto(
    Guid Id,
    Guid ProgramId,
    string ProgramName,
    DateOnly PlannedDate,
    string Status);

public sealed record CreatePlanRequest(
    Guid? ProgramId,
    DateOnly? PlannedDate);

public sealed record PlanFilterQuery(
    DateOnly? From = null,
    DateOnly? To = null);
