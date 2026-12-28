using FitTrack.Application.Exercises.Interfaces;
using FitTrack.Application.Exercises.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FitTrack.Api.Controllers;

[ApiController]
[Route("api/exercises")]
[Authorize]
public sealed class ExercisesController : ControllerBase
{
    private readonly IExerciseLibraryService _exerciseLibraryService;

    public ExercisesController(IExerciseLibraryService exerciseLibraryService)
    {
        _exerciseLibraryService = exerciseLibraryService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<ExerciseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<IReadOnlyList<ExerciseDto>>> List(
        [FromQuery] string? search,
        [FromQuery] int? categoryId,
        CancellationToken cancellationToken)
    {
        var exercises = await _exerciseLibraryService.ListExercisesAsync(
            new ExerciseFilterQuery(search, categoryId),
            cancellationToken);

        return Ok(exercises);
    }

    [HttpPost]
    [ProducesResponseType(typeof(ExerciseDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ExerciseDto>> Create(
        [FromBody] CreateCustomExerciseRequest request,
        CancellationToken cancellationToken)
    {
        var created = await _exerciseLibraryService.CreateCustomExerciseAsync(
            request,
            cancellationToken);

        return Created($"/api/exercises/{created.Id}", created);
    }
}
