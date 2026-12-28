using FitTrack.Domain.Exceptions;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace FitTrack.Api.Errors;

public sealed class GlobalExceptionHandler : IExceptionHandler
{
    private readonly ILogger<GlobalExceptionHandler> _logger;
    private readonly IProblemDetailsService _problemDetailsService;

    public GlobalExceptionHandler(
        IProblemDetailsService problemDetailsService,
        ILogger<GlobalExceptionHandler> logger)
    {
        _problemDetailsService = problemDetailsService;
        _logger = logger;
    }

    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        ProblemDetails problemDetails;

        switch (exception)
        {
            case DomainValidationException validationException:
                var validationDetails = new ValidationProblemDetails(
                    validationException.Errors.ToDictionary(
                        pair => pair.Key,
                        pair => pair.Value,
                        StringComparer.Ordinal))
                {
                    Status = StatusCodes.Status400BadRequest,
                    Title = "Doğrulama hatası",
                    Detail = validationException.Message,
                    Type = "https://tools.ietf.org/html/rfc9110#section-15.5.1"
                };
                validationDetails.Extensions["errorCode"] = "validation_error";
                problemDetails = validationDetails;
                break;

            case UnauthorizedDomainException unauthorizedException:
                problemDetails = CreateProblemDetails(
                    StatusCodes.Status401Unauthorized,
                    "Yetkisiz erişim",
                    unauthorizedException.Message,
                    "https://tools.ietf.org/html/rfc9110#section-15.5.2",
                    "unauthorized");
                break;

            case ResourceNotFoundException notFoundException:
                problemDetails = CreateProblemDetails(
                    StatusCodes.Status404NotFound,
                    "Kaynak bulunamadı",
                    notFoundException.Message,
                    "https://tools.ietf.org/html/rfc9110#section-15.5.5",
                    "not_found");
                break;

            case ResourceConflictException conflictException:
                problemDetails = CreateProblemDetails(
                    StatusCodes.Status409Conflict,
                    "İşlem çakışması",
                    conflictException.Message,
                    "https://tools.ietf.org/html/rfc9110#section-15.5.10",
                    "conflict");
                break;

            default:
                _logger.LogError(
                    exception,
                    "Unhandled exception while processing {Method} {Path} (TraceId: {TraceId})",
                    httpContext.Request.Method,
                    httpContext.Request.Path.Value,
                    httpContext.TraceIdentifier);

                problemDetails = CreateProblemDetails(
                    StatusCodes.Status500InternalServerError,
                    "Sunucu hatası",
                    "İstek işlenirken beklenmeyen bir hata oluştu.",
                    "https://tools.ietf.org/html/rfc9110#section-15.6.1",
                    "internal_error");
                break;
        }

        problemDetails.Instance = httpContext.Request.Path;
        problemDetails.Extensions["traceId"] = httpContext.TraceIdentifier;

        httpContext.Response.StatusCode = problemDetails.Status ?? StatusCodes.Status500InternalServerError;

        return await _problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            Exception = exception,
            ProblemDetails = problemDetails
        });
    }

    private static ProblemDetails CreateProblemDetails(
        int statusCode,
        string title,
        string detail,
        string type,
        string errorCode)
    {
        var details = new ProblemDetails
        {
            Status = statusCode,
            Title = title,
            Detail = detail,
            Type = type
        };
        details.Extensions["errorCode"] = errorCode;
        return details;
    }
}
