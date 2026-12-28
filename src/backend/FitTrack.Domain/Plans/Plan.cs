using FitTrack.Domain.Exceptions;
using FitTrack.Domain.Programs;

namespace FitTrack.Domain.Plans;

public sealed class Plan
{
    private Plan()
    {
    }

    private Plan(Guid id, Guid userId, Guid programId, DateOnly plannedDate)
    {
        Id = id;
        UserId = userId;
        ProgramId = programId;
        PlannedDate = plannedDate;
        Status = PlanStatus.Planned;
    }

    public Guid Id { get; private set; }

    public Guid UserId { get; private set; }

    public Guid ProgramId { get; private set; }

    public TrainingProgram? Program { get; private set; }

    public DateOnly PlannedDate { get; private set; }

    public PlanStatus Status { get; private set; }

    public static Plan Create(
        Guid userId,
        Guid programId,
        DateOnly plannedDate,
        Guid? id = null)
    {
        if (userId == Guid.Empty)
        {
            throw new UnauthorizedDomainException();
        }

        if (programId == Guid.Empty)
        {
            throw new DomainValidationException("programId", "Geçerli bir program seçilmelidir.");
        }

        if (plannedDate == default)
        {
            throw new DomainValidationException("plannedDate", "Geçerli bir plan tarihi girilmelidir.");
        }

        if (id.HasValue && id.Value == Guid.Empty)
        {
            throw new DomainValidationException("id", "Plan kimliği boş GUID olamaz.");
        }

        return new Plan(id ?? Guid.NewGuid(), userId, programId, plannedDate);
    }

    public void MarkCompleted()
    {
        if (Status == PlanStatus.Cancelled)
        {
            throw new ResourceConflictException("İptal edilmiş bir plan tamamlanamaz.");
        }

        if (Status == PlanStatus.Completed)
        {
            throw new ResourceConflictException("Bu plan için zaten bir aktivite kaydı oluşturulmuş.");
        }

        Status = PlanStatus.Completed;
    }

    public void ReopenAsPlanned()
    {
        if (Status != PlanStatus.Completed)
        {
            throw new ResourceConflictException("Yalnızca tamamlanmış bir plan yeniden planlı duruma alınabilir.");
        }

        Status = PlanStatus.Planned;
    }

    public void Cancel()
    {
        if (Status == PlanStatus.Completed)
        {
            throw new ResourceConflictException("Tamamlanmış bir plan iptal edilemez.");
        }

        if (Status == PlanStatus.Cancelled)
        {
            throw new ResourceConflictException("Bu plan zaten iptal edilmiş.");
        }

        Status = PlanStatus.Cancelled;
    }
}
