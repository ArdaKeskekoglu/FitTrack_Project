using FitTrack.Domain.Exceptions;
using FitTrack.Domain.Exercises;

namespace FitTrack.Domain.Programs;

public sealed class ProgramExercise
{
    private ProgramExercise()
    {
    }

    private ProgramExercise(Guid programId, Guid exerciseId, int sortOrder)
    {
        ProgramId = programId;
        ExerciseId = exerciseId;
        SortOrder = sortOrder;
    }

    public Guid ProgramId { get; private set; }

    public Guid ExerciseId { get; private set; }

    public Exercise? Exercise { get; private set; }

    public int SortOrder { get; private set; }

    public static ProgramExercise Create(Guid programId, Guid exerciseId, int sortOrder)
    {
        if (programId == Guid.Empty)
        {
            throw new DomainValidationException("programId", "Geçerli bir program kimliği gereklidir.");
        }

        if (exerciseId == Guid.Empty)
        {
            throw new DomainValidationException("exerciseIds", "Geçersiz egzersiz kimliği gönderildi.");
        }

        if (sortOrder <= 0)
        {
            throw new DomainValidationException("sortOrder", "Egzersiz sırası pozitif tam sayı olmalıdır.");
        }

        return new ProgramExercise(programId, exerciseId, sortOrder);
    }

    internal void UpdateSortOrder(int sortOrder)
    {
        if (sortOrder <= 0)
        {
            throw new DomainValidationException("sortOrder", "Egzersiz sırası pozitif tam sayı olmalıdır.");
        }

        SortOrder = sortOrder;
    }
}
