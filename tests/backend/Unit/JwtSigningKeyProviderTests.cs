using FitTrack.Infrastructure.Identity;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace FitTrack.Tests.Unit;

public sealed class JwtSigningKeyProviderTests
{
    [Theory]
    [InlineData("")]
    [InlineData("CHANGE_ME_RANDOM_SECRET_MIN_32_BYTES")]
    [InlineData("kisa-anahtar-16b")]
    public void Constructor_InProductionWithMissingPlaceholderOrShortSecret_ThrowsInvalidOperationException(
        string invalidSecret)
    {
        var options = Options.Create(new JwtOptions { Secret = invalidSecret });
        var productionEnv = new StubHostEnvironment(Environments.Production);

        Assert.Throws<InvalidOperationException>(() =>
            new JwtSigningKeyProvider(options, productionEnv, NullLogger<JwtSigningKeyProvider>.Instance));
    }

    [Fact]
    public void Constructor_InProductionWith32ByteSecret_CreatesSigningKey()
    {
        var options = Options.Create(new JwtOptions
        {
            Secret = "test-only-ephemeral-signing-key-32bytes!"
        });
        var productionEnv = new StubHostEnvironment(Environments.Production);

        var provider = new JwtSigningKeyProvider(
            options,
            productionEnv,
            NullLogger<JwtSigningKeyProvider>.Instance);

        var key = provider.GetSigningKey();
        Assert.NotNull(key);
        Assert.True(key.KeySize >= 256);
    }

    private sealed class StubHostEnvironment(string environmentName) : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = environmentName;

        public string ApplicationName { get; set; } = "FitTrack.Tests";

        public string ContentRootPath { get; set; } = AppContext.BaseDirectory;

        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }
}
