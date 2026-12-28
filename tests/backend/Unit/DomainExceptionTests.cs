using FitTrack.Domain.Exceptions;

namespace FitTrack.Tests.Unit;

public sealed class DomainExceptionTests
{
    [Fact]
    public void DomainValidationException_WithFieldAndError_StoresFieldError()
    {
        var exception = new DomainValidationException("name", "Program adı boş olamaz.");

        Assert.Equal("Program adı boş olamaz.", exception.Message);
        Assert.True(exception.Errors.ContainsKey("name"));
        Assert.Single(exception.Errors["name"], "Program adı boş olamaz.");
    }

    [Fact]
    public void DomainValidationException_WithMessageOnly_HasEmptyErrorsCollection()
    {
        var exception = new DomainValidationException("Geçersiz istek.");

        Assert.Equal("Geçersiz istek.", exception.Message);
        Assert.Empty(exception.Errors);
    }
}
