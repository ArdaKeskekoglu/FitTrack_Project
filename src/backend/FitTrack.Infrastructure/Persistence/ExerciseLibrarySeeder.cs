using FitTrack.Domain.Exercises;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace FitTrack.Infrastructure.Persistence;

public static class ExerciseLibrarySeeder
{
    private sealed record SeedExerciseDefinition(
        Guid Id,
        string CategoryName,
        string Name,
        string Description);

    private static readonly string[] DefaultCategoryNames =
    [
        "Kuvvet",
        "Kardiyo",
        "Esneklik",
        "Denge ve Merkez",
        "Vücut Ağırlığı"
    ];

    private static readonly SeedExerciseDefinition[] DefaultSharedExercises =
    [
        new(
            Guid.Parse("10000000-0000-0000-0000-000000000001"),
            "Kuvvet",
            "Squat",
            "Alt gövde kas gruplarını çalıştıran temel çömelme hareketi."),
        new(
            Guid.Parse("10000000-0000-0000-0000-000000000002"),
            "Kuvvet",
            "Deadlift",
            "Arka zincir ve sırt kaslarını hedefleyen yerden kaldırma hareketi."),
        new(
            Guid.Parse("10000000-0000-0000-0000-000000000003"),
            "Kuvvet",
            "Bench Press",
            "Göğüs, omuz ve arka kol kaslarını çalıştıran itiş hareketi."),
        new(
            Guid.Parse("10000000-0000-0000-0000-000000000004"),
            "Kuvvet",
            "Omuz Press",
            "Üst gövde ve omuz kaslarına yönelik baş üstü itiş hareketi."),
        new(
            Guid.Parse("10000000-0000-0000-0000-000000000005"),
            "Kardiyo",
            "Koşu Bandı",
            "Sabit veya tempolu yürüyüş ve koşu çalışması."),
        new(
            Guid.Parse("10000000-0000-0000-0000-000000000006"),
            "Kardiyo",
            "Sabit Bisiklet",
            "Düşük darbeli pedal çevirme dayanıklılık aktivitesi."),
        new(
            Guid.Parse("10000000-0000-0000-0000-000000000007"),
            "Kardiyo",
            "İp Atlama",
            "Ritim ve koordinasyon odaklı atlama çalışması."),
        new(
            Guid.Parse("10000000-0000-0000-0000-000000000008"),
            "Esneklik",
            "Hamstring Esnetme",
            "Arka bacak kaslarını rahatlatmaya yönelik esnetme hareketi."),
        new(
            Guid.Parse("10000000-0000-0000-0000-000000000009"),
            "Esneklik",
            "Omuz Açma",
            "Omuz ve üst sırt hareket açıklığını destekleyen esnetme."),
        new(
            Guid.Parse("10000000-0000-0000-0000-000000000010"),
            "Esneklik",
            "Kedi-İnek Esnetmesi",
            "Omurga mobilitesi için kontrollü nefesli esnetme hareketi."),
        new(
            Guid.Parse("10000000-0000-0000-0000-000000000011"),
            "Denge ve Merkez",
            "Plank",
            "Merkez bölgesini sabitlemeye yönelik izometrik duruş."),
        new(
            Guid.Parse("10000000-0000-0000-0000-000000000012"),
            "Denge ve Merkez",
            "Yan Plank",
            "Yan karın ve kalça stabilizasyonu için yan duruş."),
        new(
            Guid.Parse("10000000-0000-0000-0000-000000000013"),
            "Denge ve Merkez",
            "Glute Bridge",
            "Kalça ve merkez kontrolü için sırtüstü köprü hareketi."),
        new(
            Guid.Parse("10000000-0000-0000-0000-000000000014"),
            "Vücut Ağırlığı",
            "Şınav",
            "Ekipmansız üst gövde itiş hareketi."),
        new(
            Guid.Parse("10000000-0000-0000-0000-000000000015"),
            "Vücut Ağırlığı",
            "Barfiks",
            "Sırt ve kol kaslarını çalıştıran çekiş hareketi."),
        new(
            Guid.Parse("10000000-0000-0000-0000-000000000016"),
            "Vücut Ağırlığı",
            "Lunge",
            "Tek bacak denge ve alt gövde adımlama hareketi.")
    ];

    public static async Task SeedFitTrackLibraryAsync(
        this IServiceProvider services,
        IConfiguration configuration,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(services);
        ArgumentNullException.ThrowIfNull(configuration);

        var autoSeed = configuration.GetValue("Database:AutoSeed", defaultValue: true);
        if (!autoSeed)
        {
            return;
        }

        using var scope = services.CreateScope();
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>()
            .CreateLogger("FitTrack.ExerciseLibrarySeeder");

        var dbContext = scope.ServiceProvider.GetRequiredService<FitTrackDbContext>();
        if (!dbContext.Database.IsRelational())
        {
            return;
        }

        var (addedCategories, addedExercises) = await SeedAsync(dbContext, cancellationToken);
        if (addedCategories > 0 || addedExercises > 0)
        {
            logger.LogInformation(
                "Egzersiz kütüphanesi başlangıç verileri yüklendi: {Categories} kategori, {Exercises} egzersiz.",
                addedCategories,
                addedExercises);
        }
    }

    public static async Task<(int AddedCategories, int AddedExercises)> SeedAsync(
        FitTrackDbContext dbContext,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(dbContext);

        var existingCategories = await dbContext.Categories
            .ToDictionaryAsync(category => category.Name, StringComparer.OrdinalIgnoreCase, cancellationToken);

        var addedCategories = 0;
        foreach (var categoryName in DefaultCategoryNames)
        {
            if (existingCategories.ContainsKey(categoryName))
            {
                continue;
            }

            var category = Category.Create(categoryName);
            dbContext.Categories.Add(category);
            existingCategories[categoryName] = category;
            addedCategories++;
        }

        if (addedCategories > 0)
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        var existingExerciseIds = (await dbContext.Exercises
            .AsNoTracking()
            .Where(exercise => exercise.OwnerId == null)
            .Select(exercise => exercise.Id)
            .ToListAsync(cancellationToken))
            .ToHashSet();

        var addedExercises = 0;
        foreach (var definition in DefaultSharedExercises)
        {
            if (existingExerciseIds.Contains(definition.Id))
            {
                continue;
            }

            var category = existingCategories[definition.CategoryName];
            var exercise = Exercise.CreateShared(
                category.Id,
                definition.Name,
                definition.Description,
                definition.Id);

            dbContext.Exercises.Add(exercise);
            addedExercises++;
        }

        if (addedExercises > 0)
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        return (addedCategories, addedExercises);
    }
}
