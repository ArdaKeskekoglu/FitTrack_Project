using FitTrack.Api.Errors;
using FitTrack.Api.Health;
using FitTrack.Api.Security;
using FitTrack.Application;
using FitTrack.Application.Common.Security;
using FitTrack.Infrastructure;
using FitTrack.Infrastructure.Persistence;
using Microsoft.AspNetCore.HttpOverrides;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUser, HttpContextCurrentUser>();

builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddApiSecurity(builder.Configuration);
builder.Services.AddControllers();
builder.Services.AddApiErrorHandling();
builder.Services.AddOpenApi();

var app = builder.Build();

if (!app.Environment.IsEnvironment("Testing"))
{
    await app.Services.ApplyFitTrackMigrationsAsync(app.Configuration);
    await app.Services.SeedFitTrackLibraryAsync(app.Configuration);
}

app.UseForwardedHeaders();
app.UseApiSecurityHeaders();
app.UseExceptionHandler();
app.UseStatusCodePages();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseDefaultFiles();
app.UseStaticFiles();

app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapFitTrackHealthChecks();
app.MapControllers();

app.Map("/api/{**unmatched}", () => Results.Problem(
    statusCode: StatusCodes.Status404NotFound,
    title: "Kaynak bulunamadı",
    detail: "İstenen API uç noktası bulunamadı."));

var indexFilePath = Path.Combine(
    app.Environment.WebRootPath ?? Path.Combine(app.Environment.ContentRootPath, "wwwroot"),
    "index.html");

if (File.Exists(indexFilePath))
{
    app.MapFallbackToFile("index.html");
}

app.Run();

public partial class Program;
