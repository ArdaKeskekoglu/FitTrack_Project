using FitTrack.Application.Auth.Validation;
using FitTrack.Domain.Exceptions;

namespace FitTrack.Tests.Unit;

public sealed class AuthInputValidatorTests
{
    [Fact]
    public void ValidateAndNormalizeRegister_WithValidInputs_TrimsAndLowercasesEmail()
    {
        var (email, password, displayName) = AuthInputValidator.ValidateAndNormalizeRegister(
            "  Sporcu.Bir@FitTrack.Test ",
            "Antrenman2026",
            "  Sporcu Bir  ");

        Assert.Equal("sporcu.bir@fittrack.test", email);
        Assert.Equal("Antrenman2026", password);
        Assert.Equal("Sporcu Bir", displayName);
    }

    [Theory]
    [InlineData("", "Antrenman2026", "Sporcu", "email")]
    [InlineData("gecersiz-eposta", "Antrenman2026", "Sporcu", "email")]
    [InlineData("kullanici@alanadi", "Antrenman2026", "Sporcu", "email")]
    [InlineData("sporcu@fittrack.test", "kisa1", "Sporcu", "password")]
    [InlineData("sporcu@fittrack.test", "sadeceharfler", "Sporcu", "password")]
    [InlineData("sporcu@fittrack.test", "123456789", "Sporcu", "password")]
    [InlineData("sporcu@fittrack.test", "Antrenman2026", "   ", "displayName")]
    public void ValidateAndNormalizeRegister_WithInvalidInput_ThrowsDomainValidationException(
        string email,
        string password,
        string displayName,
        string expectedField)
    {
        var exception = Assert.Throws<DomainValidationException>(() =>
            AuthInputValidator.ValidateAndNormalizeRegister(email, password, displayName));

        Assert.True(exception.Errors.ContainsKey(expectedField));
    }

    [Fact]
    public void ValidateAndNormalizeDisplayName_WhenExceeds100Characters_ThrowsDomainValidationException()
    {
        var tooLongName = new string('A', 101);

        var exception = Assert.Throws<DomainValidationException>(() =>
            AuthInputValidator.ValidateAndNormalizeDisplayName(tooLongName));

        Assert.True(exception.Errors.ContainsKey("displayName"));
    }
}
