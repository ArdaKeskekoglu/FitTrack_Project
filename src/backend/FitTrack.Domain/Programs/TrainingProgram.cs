using FitTrack.Domain.Exceptions;

namespace FitTrack.Domain.Programs;

public sealed class TrainingProgram
{
    public const int MaxNameLength = 100;

    private readonly List<ProgramExercise> _exercises = [];

    private TrainingProgram()
    {
    }

    private TrainingProgram(
        Guid id,
        Guid userId,
        string name,
        DateTimeOffset createdAtUtc,
        IReadOnlyList<Guid> orderedExerciseIds)
    {
        Id = id;
        UserId = userId;
        Name = name;
        IsArchived = false;
        CreatedAtUtc = createdAtUtc;
        UpdatedAtUtc = createdAtUtc;

        for (var index = 0; index < orderedExerciseIds.Count; index++)
        {
            _exercises.Add(ProgramExercise.Create(id, orderedExerciseIds[index], index + 1));
        }
    }

    public Guid Id { get; private set; }

    public Guid UserId { get; private set; }

    public string Name { get; private set; } = string.Empty;

    public bool IsArchived { get; private set; }

    public DateTimeOffset CreatedAtUtc { get; private set; }

    public DateTimeOffset UpdatedAtUtc { get; private set; }

    public IReadOnlyList<ProgramExercise> Exercises => _exercises;

    public static TrainingProgram Create(
        Guid userId,
        string? name,
        IReadOnlyList<Guid>? exerciseIds,
        DateTimeOffset createdAtUtc,
        Guid? id = null)
    {
        if (userId == Guid.Empty)
        {
            throw new UnauthorizedDomainException();
        }

        if (id.HasValue && id.Value == Guid.Empty)
        {
            throw new DomainValidationException("id", "Program kimliği boş GUID olamaz.");
        }

        var (validatedName, validatedIds) = ValidateInputs(name, exerciseIds);
        var resolvedId = id ?? Guid.NewGuid();

        return new TrainingProgram(resolvedId, userId, validatedName, createdAtUtc, validatedIds);
    }

    public static (string Name, IReadOnlyList<Guid> OrderedExerciseIds) ValidateInputs(
        string? name,
        IReadOnlyList<Guid>? exerciseIds)
    {
        var errors = new Dictionary<string, List<string>>(StringComparer.Ordinal);

        var trimmedName = name?.Trim() ?? string.Empty;
        if (trimmedName.Length is < 1 or > MaxNameLength)
        {
            AddError(errors, "name", "Program adı 1 ile 100 karakter arasında olmalıdır.");
        }

        var normalizedExerciseIds = new List<Guid>();
        if (exerciseIds is null || exerciseIds.Count == 0)
        {
            AddError(errors, "exerciseIds", "Programa en az bir egzersiz eklenmelidir.");
        }
        else
        {
            if (exerciseIds.Any(exerciseId => exerciseId == Guid.Empty))
            {
                AddError(errors, "exerciseIds", "Geçersiz egzersiz kimliği gönderildi.");
            }

            var seen = new HashSet<Guid>();
            var hasDuplicate = false;
            foreach (var exerciseId in exerciseIds)
            {
                if (!seen.Add(exerciseId))
                {
                    hasDuplicate = true;
                }

                normalizedExerciseIds.Add(exerciseId);
            }

            if (hasDuplicate)
            {
                AddError(errors, "exerciseIds", "Aynı egzersiz bir programda birden fazla kez yer alamaz.");
            }
        }

        if (errors.Count > 0)
        {
            var readOnlyErrors = errors.ToDictionary(
                pair => pair.Key,
                pair => pair.Value.ToArray(),
                StringComparer.Ordinal);

            throw new DomainValidationException(readOnlyErrors);
        }

        return (trimmedName, normalizedExerciseIds);
    }

    public void Update(
        string? name,
        IReadOnlyList<Guid>? exerciseIds,
        DateTimeOffset updatedAtUtc)
    {
        if (IsArchived)
        {
            throw new ResourceNotFoundException("İstenen program bulunamadı.");
        }

        var (validatedName, validatedIds) = ValidateInputs(name, exerciseIds);

        Name = validatedName;
        UpdatedAtUtc = updatedAtUtc;

        var retainedSet = validatedIds.ToHashSet();
        _exercises.RemoveAll(existing => !retainedSet.Contains(existing.ExerciseId));

        for (var index = 0; index < validatedIds.Count; index++)
        {
            var exerciseId = validatedIds[index];
            var sortOrder = index + 1;
            var existing = _exercises.Find(item => item.ExerciseId == exerciseId);

            if (existing is not null)
            {
                existing.UpdateSortOrder(sortOrder);
            }
            else
            {
                _exercises.Add(ProgramExercise.Create(Id, exerciseId, sortOrder));
            }
        }
    }

    public void Archive(DateTimeOffset archivedAtUtc)
    {
        if (IsArchived)
        {
            throw new ResourceNotFoundException("İstenen program bulunamadı.");
        }

        IsArchived = true;
        UpdatedAtUtc = archivedAtUtc;
    }

    private static void AddError(IDictionary<string, List<string>> errors, string field, string message)
    {
        if (!errors.TryGetValue(field, out var fieldErrors))
        {
            fieldErrors = [];
            errors[field] = fieldErrors;
        }

        fieldErrors.Add(message);
    }
}
