using FitTrack.Application.Common.Security;
using FitTrack.Application.Exercises.Interfaces;
using FitTrack.Application.Programs.Interfaces;
using FitTrack.Application.Programs.Models;
using FitTrack.Domain.Exceptions;
using FitTrack.Domain.Exercises;
using FitTrack.Domain.Plans;
using FitTrack.Domain.Programs;
using FitTrack.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace FitTrack.Infrastructure.Programs;

public sealed class ProgramService : IProgramService
{
    private const string ProgramNotFoundMessage = "İstenen program bulunamadı.";
    private const string ActiveFuturePlansConflictMessage =
        "Bu programa bağlı aktif gelecek planlar bulunduğu için program arşivlenemez. Önce ilgili planları iptal ediniz.";

    private readonly ICurrentUser _currentUser;
    private readonly FitTrackDbContext _dbContext;
    private readonly IExerciseAccessPolicy _exerciseAccessPolicy;
    private readonly TimeProvider _timeProvider;

    public ProgramService(
        FitTrackDbContext dbContext,
        ICurrentUser currentUser,
        IExerciseAccessPolicy exerciseAccessPolicy,
        TimeProvider timeProvider)
    {
        _dbContext = dbContext;
        _currentUser = currentUser;
        _exerciseAccessPolicy = exerciseAccessPolicy;
        _timeProvider = timeProvider;
    }

    public async Task<IReadOnlyList<ProgramDetailDto>> ListMyProgramsAsync(
        CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.GetRequiredUserId();

        var programs = await _dbContext.Programs
            .AsNoTracking()
            .Include(program => program.Exercises)
                .ThenInclude(item => item.Exercise)
                    .ThenInclude(exercise => exercise!.Category)
            .Where(program => program.UserId == userId && !program.IsArchived)
            .ToListAsync(cancellationToken);

        return programs
            .OrderByDescending(program => program.UpdatedAtUtc)
            .ThenBy(program => program.Name, StringComparer.OrdinalIgnoreCase)
            .Select(MapToDto)
            .ToArray();
    }

    public async Task<ProgramDetailDto> GetMyProgramByIdAsync(
        Guid programId,
        CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.GetRequiredUserId();

        var program = await _dbContext.Programs
            .AsNoTracking()
            .Include(item => item.Exercises)
                .ThenInclude(pe => pe.Exercise)
                    .ThenInclude(exercise => exercise!.Category)
            .SingleOrDefaultAsync(
                item => item.Id == programId && item.UserId == userId && !item.IsArchived,
                cancellationToken);

        if (program is null)
        {
            throw new ResourceNotFoundException(ProgramNotFoundMessage);
        }

        return MapToDto(program);
    }

    public async Task<ProgramDetailDto> CreateProgramAsync(
        CreateProgramRequest request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        var userId = _currentUser.GetRequiredUserId();
        var (validatedName, orderedExerciseIds) = TrainingProgram.ValidateInputs(
            request.Name,
            request.ExerciseIds);

        var accessibleExercises = await _exerciseAccessPolicy.GetAccessibleByIdsOrThrowAsync(
            orderedExerciseIds,
            userId,
            cancellationToken);

        var now = _timeProvider.GetUtcNow();
        var program = TrainingProgram.Create(
            userId,
            validatedName,
            orderedExerciseIds,
            now);

        _dbContext.Programs.Add(program);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return MapToDto(program, accessibleExercises);
    }

    public async Task<ProgramDetailDto> UpdateProgramAsync(
        Guid programId,
        UpdateProgramRequest request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        var userId = _currentUser.GetRequiredUserId();

        var program = await _dbContext.Programs
            .Include(item => item.Exercises)
            .SingleOrDefaultAsync(
                item => item.Id == programId && item.UserId == userId && !item.IsArchived,
                cancellationToken);

        if (program is null)
        {
            throw new ResourceNotFoundException(ProgramNotFoundMessage);
        }

        var (validatedName, orderedExerciseIds) = TrainingProgram.ValidateInputs(
            request.Name,
            request.ExerciseIds);

        var accessibleExercises = await _exerciseAccessPolicy.GetAccessibleByIdsOrThrowAsync(
            orderedExerciseIds,
            userId,
            cancellationToken);

        program.Update(validatedName, orderedExerciseIds, _timeProvider.GetUtcNow());
        await _dbContext.SaveChangesAsync(cancellationToken);

        return MapToDto(program, accessibleExercises);
    }

    public async Task ArchiveProgramAsync(
        Guid programId,
        CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.GetRequiredUserId();

        var program = await _dbContext.Programs
            .SingleOrDefaultAsync(
                item => item.Id == programId && item.UserId == userId && !item.IsArchived,
                cancellationToken);

        if (program is null)
        {
            throw new ResourceNotFoundException(ProgramNotFoundMessage);
        }

        var today = DateOnly.FromDateTime(_timeProvider.GetUtcNow().UtcDateTime);
        var hasActiveFuturePlans = await _dbContext.Plans
            .AsNoTracking()
            .AnyAsync(
                plan => plan.ProgramId == programId
                    && plan.UserId == userId
                    && plan.Status == PlanStatus.Planned
                    && plan.PlannedDate >= today,
                cancellationToken);

        if (hasActiveFuturePlans)
        {
            throw new ResourceConflictException(ActiveFuturePlansConflictMessage);
        }

        program.Archive(_timeProvider.GetUtcNow());
        await _dbContext.SaveChangesAsync(cancellationToken);
    }

    private static ProgramDetailDto MapToDto(TrainingProgram program)
    {
        var items = program.Exercises
            .OrderBy(item => item.SortOrder)
            .Select(item =>
            {
                var exercise = item.Exercise;
                return new ProgramExerciseItemDto(
                    item.ExerciseId,
                    exercise?.CategoryId ?? 0,
                    exercise?.Category?.Name ?? string.Empty,
                    exercise?.Name ?? string.Empty,
                    exercise?.IsCustom ?? false,
                    item.SortOrder);
            })
            .ToArray();

        return new ProgramDetailDto(program.Id, program.Name, items);
    }

    private static ProgramDetailDto MapToDto(
        TrainingProgram program,
        IReadOnlyDictionary<Guid, Exercise> exerciseLookup)
    {
        var items = program.Exercises
            .OrderBy(item => item.SortOrder)
            .Select(item =>
            {
                var exercise = exerciseLookup[item.ExerciseId];
                return new ProgramExerciseItemDto(
                    item.ExerciseId,
                    exercise.CategoryId,
                    exercise.Category?.Name ?? string.Empty,
                    exercise.Name,
                    exercise.IsCustom,
                    item.SortOrder);
            })
            .ToArray();

        return new ProgramDetailDto(program.Id, program.Name, items);
    }
}
