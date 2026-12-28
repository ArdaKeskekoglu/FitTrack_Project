using FitTrack.Application.Activities.Interfaces;
using FitTrack.Application.Auth.Interfaces;
using FitTrack.Application.Exercises.Interfaces;
using FitTrack.Application.Plans.Interfaces;
using FitTrack.Application.Programs.Interfaces;
using FitTrack.Application.Stats.Interfaces;
using FitTrack.Infrastructure.Activities;
using FitTrack.Infrastructure.Exercises;
using FitTrack.Infrastructure.Identity;
using FitTrack.Infrastructure.Persistence;
using FitTrack.Infrastructure.Plans;
using FitTrack.Infrastructure.Programs;
using FitTrack.Infrastructure.Stats;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace FitTrack.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(services);
        ArgumentNullException.ThrowIfNull(configuration);

        services.TryAddSingleton(TimeProvider.System);

        services.Configure<JwtOptions>(configuration.GetSection(JwtOptions.SectionName));

        var rawConnectionString = configuration.GetConnectionString("Default")
            ?? configuration.GetConnectionString("Test")
            ?? configuration["DATABASE_URL"];

        var connectionString = PostgreSqlConnectionStringNormalizer.Normalize(rawConnectionString);

        services.AddDbContext<FitTrackDbContext>(options =>
        {
            if (!string.IsNullOrWhiteSpace(connectionString))
            {
                options.UseNpgsql(connectionString);
            }
        });

        services.AddIdentityCore<ApplicationUser>(options =>
            {
                options.User.RequireUniqueEmail = true;
                options.Password.RequiredLength = 8;
                options.Password.RequireDigit = true;
                options.Password.RequireLowercase = false;
                options.Password.RequireUppercase = false;
                options.Password.RequireNonAlphanumeric = false;
            })
            .AddRoles<IdentityRole<Guid>>()
            .AddEntityFrameworkStores<FitTrackDbContext>();

        services.AddSingleton<IJwtSigningKeyProvider, JwtSigningKeyProvider>();
        services.AddScoped<IJwtTokenGenerator, JwtTokenGenerator>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IProfileService, ProfileService>();
        services.AddScoped<IExerciseAccessPolicy, ExerciseAccessPolicy>();
        services.AddScoped<IExerciseLibraryService, ExerciseLibraryService>();
        services.AddScoped<IProgramService, ProgramService>();
        services.AddScoped<IPlanService, PlanService>();
        services.AddScoped<IActivityService, ActivityService>();
        services.AddScoped<IStatsService, StatsService>();

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer();

        services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
            .Configure<IJwtSigningKeyProvider, IOptions<JwtOptions>, TimeProvider>(
                (bearerOptions, keyProvider, jwtOptions, timeProvider) =>
                {
                    var settings = jwtOptions.Value;

                    bearerOptions.MapInboundClaims = false;
                    bearerOptions.TokenValidationParameters = new TokenValidationParameters
                    {
                        ValidateIssuerSigningKey = true,
                        IssuerSigningKey = keyProvider.GetSigningKey(),
                        ValidateIssuer = true,
                        ValidIssuer = settings.Issuer,
                        ValidateAudience = true,
                        ValidAudience = settings.Audience,
                        ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
                        ValidateLifetime = true,
                        ClockSkew = TimeSpan.FromSeconds(15),
                        LifetimeValidator = (notBefore, expires, _, _) =>
                        {
                            var now = timeProvider.GetUtcNow().UtcDateTime;
                            var skew = TimeSpan.FromSeconds(15);
                            if (notBefore.HasValue && now + skew < notBefore.Value)
                            {
                                return false;
                            }

                            return expires.HasValue && now - skew < expires.Value;
                        }
                    };

                    bearerOptions.Events = new JwtBearerEvents
                    {
                        OnChallenge = async context =>
                        {
                            context.HandleResponse();

                            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                            context.Response.Headers.WWWAuthenticate = "Bearer";

                            var problemDetails = new ProblemDetails
                            {
                                Status = StatusCodes.Status401Unauthorized,
                                Title = "Yetkisiz erişim",
                                Detail = "Bu kaynağa erişmek için geçerli bir erişim belirteci (Bearer token) gereklidir.",
                                Type = "https://tools.ietf.org/html/rfc9110#section-15.5.2",
                                Instance = context.Request.Path
                            };
                            problemDetails.Extensions["errorCode"] = "unauthorized";
                            problemDetails.Extensions["traceId"] = context.HttpContext.TraceIdentifier;

                            var problemService = context.HttpContext.RequestServices
                                .GetRequiredService<IProblemDetailsService>();

                            await problemService.WriteAsync(new ProblemDetailsContext
                            {
                                HttpContext = context.HttpContext,
                                ProblemDetails = problemDetails
                            });
                        }
                    };
                });

        services.AddAuthorization();
        services.AddHealthChecks()
            .AddCheck<DatabaseHealthCheck>("database");

        return services;
    }
}
