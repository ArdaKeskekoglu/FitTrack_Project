namespace FitTrack.Domain.Exceptions;

public sealed class ResourceConflictException : DomainException
{
    public ResourceConflictException(string message)
        : base(message)
    {
    }
}
