using System.ComponentModel.DataAnnotations;
using FitTrack.Domain.Exceptions;
using Microsoft.AspNetCore.Mvc;

namespace FitTrack.Tests.Integration;

[ApiController]
[Route("api/_test-errors")]
public sealed class TestErrorsController : ControllerBase
{
    [HttpGet("validation")]
    public IActionResult ThrowValidation() =>
        throw new DomainValidationException("name", "Program adı 1-100 karakter olmalıdır.");

    [HttpGet("unauthorized")]
    public IActionResult ThrowUnauthorized() =>
        throw new UnauthorizedDomainException("Oturum doğrulanamadı.");

    [HttpGet("not-found")]
    public IActionResult ThrowNotFound() =>
        throw new ResourceNotFoundException("Program bulunamadı.");

    [HttpGet("conflict")]
    public IActionResult ThrowConflict() =>
        throw new ResourceConflictException("Bu e-posta adresi zaten kullanımda.");

    [HttpGet("unhandled")]
    public IActionResult ThrowUnhandled() =>
        throw new InvalidOperationException("Host=db;Password=SUPER_SECRET_DO_NOT_LEAK");

    [HttpPost("model-validation")]
    public IActionResult ValidateModel([FromBody] SampleValidatedRequest request) =>
        Ok(new { request.Name });
}

public sealed class SampleValidatedRequest
{
    [Required]
    [StringLength(100, MinimumLength = 1)]
    public string Name { get; init; } = string.Empty;
}
