namespace FitTrack.Domain.Exceptions;

public sealed class ResourceNotFoundException : DomainException
{
    public ResourceNotFoundException(string message = "İstenen kayıt bulunamadı.")
        : base(message)
    {
    }
}
