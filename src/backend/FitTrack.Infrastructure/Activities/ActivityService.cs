using FitTrack.Application.Activities.Interfaces;
using FitTrack.Application.Activities.Models;
using FitTrack.Application.Common.Security;
using FitTrack.Application.Exercises.Interfaces;
using FitTrack.Domain.Activities;
using FitTrack.Domain.Exceptions;
using FitTrack.Domain.Plans;
using FitTrack.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace FitTrack.Infrastructure.Activities;

public sealed class ActivityService : IActivityService
{
    private const string ActivityNotFoundMessage = "İstenen aktivite kaydı bulunamadı.";
    private const string PlanNotFoundMessage = "İstenen plan bulunamadı.";
    private const string DuplicatePlanActivityMessage = "Bu plan için zaten bir aktivite kaydı oluşturulmuş.";

    private readonly FitTrackDbContext _dbContext;
    private readonly ICurrentUser _currentUser;
    private readonly IExerciseAccessPolicy _exerciseAccessPolicy;
    private readonly TimeProvider _timeProvider;

    public ActivityService(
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

    public async Task<IReadOnlyList<ActivityDto>> ListMyActivitiesAsync(
        ActivityFilterQuery query,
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

        var activities = await activitiesQuery
            .ToListAsync(cancellationToken);

        return activities
            .OrderByDescending(activity => activity.ActivityDate)
            .ThenByDescending(activity => activity.CreatedAtUtc)
            .Select(MapToDto)
            .ToArray();
    }

    public async Task<ActivityDto> GetMyActivityByIdAsync(
        Guid activityId,
        CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.GetRequiredUserId();

        var activity = await _dbContext.Activities
            .AsNoTracking()
            .Include(item => item.Items)
            .SingleOrDefaultAsync(
                item => item.Id == activityId && item.UserId == userId,
                cancellationToken);

        if (activity is null)
        {
            throw new ResourceNotFoundException(ActivityNotFoundMessage);
        }

        return MapToDto(activity);
    }

    public async Task<ActivityDto> CreateActivityAsync(
        CreateActivityRequest request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        var userId = _currentUser.GetRequiredUserId();

        var now = _timeProvider.GetUtcNow();
        var today = DateOnly.FromDateTime(now.UtcDateTime);

        var (activityDate, itemRequests) = ValidateRequestBasics(
            request.PlanId,
            includePlanIdValidation: true,
            request.ActivityDate,
            today,
            request.Title,
            request.Notes,
            request.Items);

        var snapshotInputs = await BuildItemSnapshotsAsync(
            itemRequests,
            userId,
            cancellationToken);

        var activity = Activity.Create(
            userId,
            request.PlanId,
            activityDate,
            today,
            request.Title,
            request.Notes,
            snapshotInputs,
            now);

        await using var transaction = await _dbContext.Database.BeginTransactionAsync(cancellationToken);

        if (request.PlanId.HasValue)
        {
            var planId = request.PlanId.Value;
            var plan = await _dbContext.Plans
                .SingleOrDefaultAsync(
                    item => item.Id == planId && item.UserId == userId,
                    cancellationToken);

            if (plan is null)
            {
                throw new ResourceNotFoundException(PlanNotFoundMessage);
            }

            plan.MarkCompleted();

            var alreadyExists = await _dbContext.Activities
                .AsNoTracking()
                .AnyAsync(item => item.PlanId == planId, cancellationToken);

            if (alreadyExists)
            {
                throw new ResourceConflictException(DuplicatePlanActivityMessage);
            }
        }

        _dbContext.Activities.Add(activity);

        try
        {
            await _dbContext.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (IsUniqueConstraintViolation(exception))
        {
            await transaction.RollbackAsync(cancellationToken);
            throw new ResourceConflictException(DuplicatePlanActivityMessage);
        }

        return MapToDto(activity);
    }

    public async Task<ActivityDto> UpdateActivityAsync(
        Guid activityId,
        UpdateActivityRequest request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        var userId = _currentUser.GetRequiredUserId();

        var activity = await _dbContext.Activities
            .Include(item => item.Items)
            .SingleOrDefaultAsync(
                item => item.Id == activityId && item.UserId == userId,
                cancellationToken);

        if (activity is null)
        {
            throw new ResourceNotFoundException(ActivityNotFoundMessage);
        }

        var now = _timeProvider.GetUtcNow();
        var today = DateOnly.FromDateTime(now.UtcDateTime);

        var (activityDate, itemRequests) = ValidateRequestBasics(
            planId: null,
            includePlanIdValidation: false,
            request.ActivityDate,
            today,
            request.Title,
            request.Notes,
            request.Items);

        var snapshotInputs = await BuildItemSnapshotsAsync(
            itemRequests,
            userId,
            cancellationToken);

        var previousItems = activity.Items.ToArray();
        _dbContext.ActivityItems.RemoveRange(previousItems);

        activity.Update(
            activityDate,
            today,
            request.Title,
            request.Notes,
            snapshotInputs,
            now);

        _dbContext.ActivityItems.AddRange(activity.Items);

        await _dbContext.SaveChangesAsync(cancellationToken);

        return MapToDto(activity);
    }

    public async Task DeleteActivityAsync(
        Guid activityId,
        CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.GetRequiredUserId();

        await using var transaction = await _dbContext.Database.BeginTransactionAsync(cancellationToken);

        var activity = await _dbContext.Activities
            .Include(item => item.Items)
            .SingleOrDefaultAsync(
                item => item.Id == activityId && item.UserId == userId,
                cancellationToken);

        if (activity is null)
        {
            throw new ResourceNotFoundException(ActivityNotFoundMessage);
        }

        if (activity.PlanId.HasValue)
        {
            var planId = activity.PlanId.Value;
            var plan = await _dbContext.Plans
                .Include(item => item.Program)
                .SingleOrDefaultAsync(
                    item => item.Id == planId && item.UserId == userId,
                    cancellationToken);

            if (plan is not null && plan.Status == PlanStatus.Completed)
            {
                plan.ReopenAsPlanned();
                if (plan.Program?.IsArchived == true)
                {
                    plan.Cancel();
                }
            }
        }

        _dbContext.Activities.Remove(activity);
        await _dbContext.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }

    private async Task<IReadOnlyList<ActivityItemSnapshotInput>> BuildItemSnapshotsAsync(
        IReadOnlyList<ActivityItemRequest> itemRequests,
        Guid userId,
        CancellationToken cancellationToken)
    {
        var exerciseIds = itemRequests
            .Select(item => item.ExerciseId!.Value)
            .Distinct()
            .ToArray();

        var exercises = await _exerciseAccessPolicy.GetAccessibleByIdsOrThrowAsync(
            exerciseIds,
            userId,
            cancellationToken);

        return itemRequests
            .Select(item =>
            {
                var exercise = exercises[item.ExerciseId!.Value];
                return new ActivityItemSnapshotInput(
                    exercise.Id,
                    exercise.Name,
                    exercise.Category?.Name ?? string.Empty,
                    item.Sets,
                    item.Repetitions);
            })
            .ToArray();
    }

    private static (DateOnly ActivityDate, IReadOnlyList<ActivityItemRequest> Items) ValidateRequestBasics(
        Guid? planId,
        bool includePlanIdValidation,
        DateOnly? activityDate,
        DateOnly today,
        string? title,
        string? notes,
        IReadOnlyList<ActivityItemRequest>? items)
    {
        var errors = new Dictionary<string, string[]>(StringComparer.Ordinal);

        if (includePlanIdValidation && planId.HasValue && planId.Value == Guid.Empty)
        {
            errors["planId"] = ["Plan kimliği boş GUID olamaz."];
        }

        if (!activityDate.HasValue || activityDate.Value == default)
        {
            errors["activityDate"] = ["Geçerli bir aktivite tarihi girilmelidir."];
        }
        else if (activityDate.Value > today)
        {
            errors["activityDate"] = ["Gerçekleşen aktivite tarihi gelecekte olamaz."];
        }

        var trimmedTitle = title?.Trim() ?? string.Empty;
        if (trimmedTitle.Length is < 1 or > Activity.MaxTitleLength)
        {
            errors["title"] = ["Aktivite başlığı 1 ile 120 karakter arasında olmalıdır."];
        }

        var trimmedNotes = notes?.Trim() ?? string.Empty;
        if (trimmedNotes.Length > Activity.MaxNotesLength)
        {
            errors["notes"] = ["Aktivite notu en fazla 1000 karakter olabilir."];
        }

        if (items is null || items.Count == 0)
        {
            errors["items"] = ["En az bir tamamlanan egzersiz eklenmelidir."];
        }
        else
        {
            for (var index = 0; index < items.Count; index++)
            {
                var item = items[index];
                if (!item.ExerciseId.HasValue || item.ExerciseId.Value == Guid.Empty)
                {
                    errors[$"items[{index}].exerciseId"] = ["Geçerli bir egzersiz seçilmelidir."];
                }

                if (item.Sets.HasValue && item.Sets.Value <= 0)
                {
                    errors[$"items[{index}].sets"] = ["Set sayısı girildiyse pozitif tam sayı olmalıdır."];
                }

                if (item.Repetitions.HasValue && item.Repetitions.Value <= 0)
                {
                    errors[$"items[{index}].repetitions"] = ["Tekrar sayısı girildiyse pozitif tam sayı olmalıdır."];
                }
            }
        }

        if (errors.Count > 0)
        {
            throw new DomainValidationException(errors);
        }

        return (activityDate!.Value, items!);
    }

    private static bool IsUniqueConstraintViolation(DbUpdateException exception)
    {
        if (exception.InnerException is PostgresException postgresException
            && postgresException.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return true;
        }

        return exception.InnerException?.Message.Contains(
            "UNIQUE constraint failed",
            StringComparison.OrdinalIgnoreCase) == true;
    }

    private static ActivityDto MapToDto(Activity activity)
    {
        var items = activity.Items
            .OrderBy(item => item.SortOrder)
            .Select(item => new ActivityItemDto(
                item.Id,
                item.ExerciseId,
                item.ExerciseNameSnapshot,
                item.CategorySnapshot,
                item.Sets,
                item.Repetitions,
                item.SortOrder))
            .ToArray();

        return new ActivityDto(
            activity.Id,
            activity.PlanId,
            activity.ActivityDate,
            activity.TitleSnapshot,
            activity.Notes,
            items);
    }
}
