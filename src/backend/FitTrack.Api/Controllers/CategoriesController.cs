using FitTrack.Application.Exercises.Interfaces;
using FitTrack.Application.Exercises.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FitTrack.Api.Controllers;

[ApiController]
[Route("api/categories")]
[Authorize]
public sealed class CategoriesController : ControllerBase
{
    private readonly IExerciseLibraryService _exerciseLibraryService;

    public CategoriesController(IExerciseLibraryService exerciseLibraryService)
    {
        _exerciseLibraryService = exerciseLibraryService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<CategoryDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<IReadOnlyList<CategoryDto>>> List(
        CancellationToken cancellationToken)
    {
        var categories = await _exerciseLibraryService.ListCategoriesAsync(cancellationToken);
        return Ok(categories);
    }
}
