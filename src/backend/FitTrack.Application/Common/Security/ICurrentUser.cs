namespace FitTrack.Application.Common.Security;

public interface ICurrentUser
{
    bool IsAuthenticated { get; }

    Guid? UserId { get; }

    Guid GetRequiredUserId();
}
