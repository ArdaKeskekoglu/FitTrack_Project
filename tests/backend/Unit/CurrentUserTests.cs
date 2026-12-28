using System.Security.Claims;
using FitTrack.Api.Security;
using FitTrack.Domain.Exceptions;
using Microsoft.AspNetCore.Http;

namespace FitTrack.Tests.Unit;

public sealed class CurrentUserTests
{
    [Fact]
    public void GetRequiredUserId_WhenHttpContextIsNull_ThrowsUnauthorizedDomainException()
    {
        var accessor = new HttpContextAccessor { HttpContext = null };
        var currentUser = new HttpContextCurrentUser(accessor);

        Assert.False(currentUser.IsAuthenticated);
        Assert.Null(currentUser.UserId);
        Assert.Throws<UnauthorizedDomainException>(() => currentUser.GetRequiredUserId());
    }

    [Fact]
    public void GetRequiredUserId_WhenIdentityIsUnauthenticated_ThrowsUnauthorizedDomainException()
    {
        var context = new DefaultHttpContext
        {
            User = new ClaimsPrincipal(new ClaimsIdentity())
        };
        var currentUser = new HttpContextCurrentUser(new HttpContextAccessor { HttpContext = context });

        Assert.False(currentUser.IsAuthenticated);
        Assert.Null(currentUser.UserId);
        Assert.Throws<UnauthorizedDomainException>(() => currentUser.GetRequiredUserId());
    }

    [Fact]
    public void GetRequiredUserId_WhenAuthenticatedWithNameIdentifier_ReturnsUserId()
    {
        var expectedId = Guid.NewGuid();
        var identity = new ClaimsIdentity(
            [new Claim(ClaimTypes.NameIdentifier, expectedId.ToString())],
            authenticationType: "TestAuth");
        var context = new DefaultHttpContext
        {
            User = new ClaimsPrincipal(identity)
        };
        var currentUser = new HttpContextCurrentUser(new HttpContextAccessor { HttpContext = context });

        Assert.True(currentUser.IsAuthenticated);
        Assert.Equal(expectedId, currentUser.UserId);
        Assert.Equal(expectedId, currentUser.GetRequiredUserId());
    }

    [Fact]
    public void GetRequiredUserId_WhenAuthenticatedWithSubClaim_ReturnsUserId()
    {
        var expectedId = Guid.NewGuid();
        var identity = new ClaimsIdentity(
            [new Claim("sub", expectedId.ToString())],
            authenticationType: "Bearer");
        var context = new DefaultHttpContext
        {
            User = new ClaimsPrincipal(identity)
        };
        var currentUser = new HttpContextCurrentUser(new HttpContextAccessor { HttpContext = context });

        Assert.True(currentUser.IsAuthenticated);
        Assert.Equal(expectedId, currentUser.UserId);
        Assert.Equal(expectedId, currentUser.GetRequiredUserId());
    }

    [Theory]
    [InlineData("not-a-guid")]
    [InlineData("00000000-0000-0000-0000-000000000000")]
    public void GetRequiredUserId_WhenClaimIsInvalidOrEmptyGuid_ThrowsUnauthorizedDomainException(string invalidClaim)
    {
        var identity = new ClaimsIdentity(
            [new Claim(ClaimTypes.NameIdentifier, invalidClaim)],
            authenticationType: "Bearer");
        var context = new DefaultHttpContext
        {
            User = new ClaimsPrincipal(identity)
        };
        var currentUser = new HttpContextCurrentUser(new HttpContextAccessor { HttpContext = context });

        Assert.True(currentUser.IsAuthenticated);
        Assert.Null(currentUser.UserId);
        Assert.Throws<UnauthorizedDomainException>(() => currentUser.GetRequiredUserId());
    }
}
