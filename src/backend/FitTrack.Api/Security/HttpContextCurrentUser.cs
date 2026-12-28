using System.Security.Claims;
using FitTrack.Application.Common.Security;
using FitTrack.Domain.Exceptions;

namespace FitTrack.Api.Security;

public sealed class HttpContextCurrentUser : ICurrentUser
{
    private const string SubjectClaimType = "sub";
    private readonly IHttpContextAccessor _httpContextAccessor;

    public HttpContextCurrentUser(IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    public bool IsAuthenticated =>
        _httpContextAccessor.HttpContext?.User.Identity?.IsAuthenticated == true;

    public Guid? UserId
    {
        get
        {
            if (!IsAuthenticated)
            {
                return null;
            }

            var principal = _httpContextAccessor.HttpContext?.User;
            var rawId = principal?.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? principal?.FindFirstValue(SubjectClaimType);

            return Guid.TryParse(rawId, out var userId) && userId != Guid.Empty
                ? userId
                : null;
        }
    }

    public Guid GetRequiredUserId()
    {
        return UserId ?? throw new UnauthorizedDomainException();
    }
}
