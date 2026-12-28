using Microsoft.AspNetCore.Mvc;

namespace FitTrack.Api.Errors;

public static class ProblemDetailsSetup
{
    public static IServiceCollection AddApiErrorHandling(this IServiceCollection services)
    {
        services.AddProblemDetails(options =>
        {
            options.CustomizeProblemDetails = context =>
            {
                context.ProblemDetails.Instance ??= context.HttpContext.Request.Path;
                context.ProblemDetails.Extensions.TryAdd("traceId", context.HttpContext.TraceIdentifier);

                if (context.ProblemDetails.Status == StatusCodes.Status401Unauthorized)
                {
                    context.ProblemDetails.Title = "Yetkisiz erişim";
                    context.ProblemDetails.Detail ??= "Bu kaynağa erişmek için giriş yapmalısınız.";
                    context.ProblemDetails.Extensions.TryAdd("errorCode", "unauthorized");
                }
                else if (context.ProblemDetails.Status == StatusCodes.Status403Forbidden)
                {
                    context.ProblemDetails.Title = "Erişim reddedildi";
                    context.ProblemDetails.Detail ??= "Bu işlemi gerçekleştirmek için yetkiniz bulunmuyor.";
                    context.ProblemDetails.Extensions.TryAdd("errorCode", "forbidden");
                }
                else if (context.ProblemDetails.Status == StatusCodes.Status404NotFound)
                {
                    context.ProblemDetails.Title = "Kaynak bulunamadı";
                    context.ProblemDetails.Detail ??= "İstenen uç nokta veya kayıt bulunamadı.";
                    context.ProblemDetails.Extensions.TryAdd("errorCode", "not_found");
                }
            };
        });

        services.AddExceptionHandler<GlobalExceptionHandler>();

        services.PostConfigure<ApiBehaviorOptions>(options =>
        {
            options.InvalidModelStateResponseFactory = actionContext =>
            {
                var problemDetails = new ValidationProblemDetails(actionContext.ModelState)
                {
                    Status = StatusCodes.Status400BadRequest,
                    Title = "Doğrulama hatası",
                    Detail = "Girilen veriler doğrulama kurallarını sağlamıyor.",
                    Type = "https://tools.ietf.org/html/rfc9110#section-15.5.1",
                    Instance = actionContext.HttpContext.Request.Path
                };

                problemDetails.Extensions["errorCode"] = "validation_error";
                problemDetails.Extensions["traceId"] = actionContext.HttpContext.TraceIdentifier;

                return new BadRequestObjectResult(problemDetails)
                {
                    ContentTypes = { "application/problem+json" }
                };
            };
        });

        return services;
    }
}
