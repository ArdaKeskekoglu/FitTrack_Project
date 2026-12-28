using System.Globalization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Server.Kestrel.Core;
using Microsoft.Extensions.Options;

namespace FitTrack.Api.Security;

public static class ApiSecurityExtensions
{
    public static IServiceCollection AddApiSecurity(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(services);
        ArgumentNullException.ThrowIfNull(configuration);

        services.Configure<SecurityOptions>(configuration.GetSection(SecurityOptions.SectionName));

        services.AddOptions<KestrelServerOptions>()
            .Configure<IOptions<SecurityOptions>>((kestrel, securityOptionsAccessor) =>
            {
                var maxBodyBytes = securityOptionsAccessor.Value.MaxRequestBodyBytes > 0
                    ? securityOptionsAccessor.Value.MaxRequestBodyBytes
                    : 262_144;

                kestrel.AddServerHeader = false;
                kestrel.Limits.MaxRequestBodySize = maxBodyBytes;
            });

        services.AddRateLimiter();

        services.AddOptions<RateLimiterOptions>()
            .Configure<IOptions<SecurityOptions>>((limiterOptions, securityOptionsAccessor) =>
            {
                var configured = securityOptionsAccessor.Value;
                var permitLimit = configured.AuthPermitLimit > 0 ? configured.AuthPermitLimit : 15;
                var windowSeconds = configured.AuthWindowSeconds > 0 ? configured.AuthWindowSeconds : 60;

                limiterOptions.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

                limiterOptions.OnRejected = async (context, cancellationToken) =>
                {
                    var retryAfterSeconds = windowSeconds;
                    if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter)
                        && retryAfter > TimeSpan.Zero)
                    {
                        retryAfterSeconds = Math.Max(1, (int)Math.Ceiling(retryAfter.TotalSeconds));
                    }

                    context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
                    context.HttpContext.Response.Headers.RetryAfter =
                        retryAfterSeconds.ToString(CultureInfo.InvariantCulture);

                    var problemDetails = new ProblemDetails
                    {
                        Status = StatusCodes.Status429TooManyRequests,
                        Title = "Çok fazla istek",
                        Detail = "Çok fazla kimlik doğrulama denemesi yapıldı. Lütfen kısa bir süre bekleyip tekrar deneyin.",
                        Type = "https://tools.ietf.org/html/rfc9110#section-15.5.21",
                        Instance = context.HttpContext.Request.Path
                    };
                    problemDetails.Extensions["errorCode"] = "rate_limit_exceeded";
                    problemDetails.Extensions["traceId"] = context.HttpContext.TraceIdentifier;

                    var problemDetailsService = context.HttpContext.RequestServices
                        .GetRequiredService<IProblemDetailsService>();

                    await problemDetailsService.WriteAsync(new ProblemDetailsContext
                    {
                        HttpContext = context.HttpContext,
                        ProblemDetails = problemDetails
                    });

                    _ = cancellationToken;
                };

                limiterOptions.AddPolicy(SecurityOptions.AuthRateLimitPolicyName, httpContext =>
                {
                    var partitionKey = httpContext.Connection.RemoteIpAddress?.ToString() ?? "local-client";

                    return RateLimitPartition.GetFixedWindowLimiter(
                        partitionKey,
                        _ => new FixedWindowRateLimiterOptions
                        {
                            PermitLimit = permitLimit,
                            Window = TimeSpan.FromSeconds(windowSeconds),
                            QueueLimit = 0,
                            AutoReplenishment = true
                        });
                });
            });

        return services;
    }

    public static IApplicationBuilder UseApiSecurityHeaders(this IApplicationBuilder app)
    {
        ArgumentNullException.ThrowIfNull(app);

        return app.Use(async (context, next) =>
        {
            context.Response.OnStarting(() =>
            {
                ApplySecurityHeaders(context);
                return Task.CompletedTask;
            });

            await next();

            if (!context.Response.HasStarted)
            {
                ApplySecurityHeaders(context);
            }
        });
    }

    private static void ApplySecurityHeaders(HttpContext context)
    {
        var headers = context.Response.Headers;
        headers.TryAdd("X-Content-Type-Options", "nosniff");
        headers.TryAdd("X-Frame-Options", "DENY");
        headers.TryAdd("Referrer-Policy", "strict-origin-when-cross-origin");
        headers.TryAdd("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

        if (context.Request.Path.StartsWithSegments("/api")
            || context.Request.Path.StartsWithSegments("/health"))
        {
            headers["Cache-Control"] = "no-store";
        }
    }
}
