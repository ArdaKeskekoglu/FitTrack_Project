namespace FitTrack.Domain.Exceptions;

public sealed class UnauthorizedDomainException : DomainException
{
    public UnauthorizedDomainException(string message = "Bu işlem için geçerli bir oturum gereklidir.")
        : base(message)
    {
    }
}
