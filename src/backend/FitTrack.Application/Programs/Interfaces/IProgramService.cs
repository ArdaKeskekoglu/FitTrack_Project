using FitTrack.Application.Programs.Models;

namespace FitTrack.Application.Programs.Interfaces;

public interface IProgramService
{
    Task<IReadOnlyList<ProgramDetailDto>> ListMyProgramsAsync(
        CancellationToken cancellationToken = default);

    Task<ProgramDetailDto> GetMyProgramByIdAsync(
        Guid programId,
        CancellationToken cancellationToken = default);

    Task<ProgramDetailDto> CreateProgramAsync(
        CreateProgramRequest request,
        CancellationToken cancellationToken = default);

    Task<ProgramDetailDto> UpdateProgramAsync(
        Guid programId,
        UpdateProgramRequest request,
        CancellationToken cancellationToken = default);

    Task ArchiveProgramAsync(
        Guid programId,
        CancellationToken cancellationToken = default);
}
