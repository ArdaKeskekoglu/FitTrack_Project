using FitTrack.Domain.Activities;
using FitTrack.Domain.Exercises;
using FitTrack.Domain.Plans;
using FitTrack.Domain.Programs;
using FitTrack.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace FitTrack.Infrastructure.Persistence;

public sealed class FitTrackDbContext
    : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>
{
    public FitTrackDbContext(DbContextOptions<FitTrackDbContext> options)
        : base(options)
    {
    }

    public DbSet<Category> Categories => Set<Category>();

    public DbSet<Exercise> Exercises => Set<Exercise>();

    public DbSet<TrainingProgram> Programs => Set<TrainingProgram>();

    public DbSet<ProgramExercise> ProgramExercises => Set<ProgramExercise>();

    public DbSet<Plan> Plans => Set<Plan>();

    public DbSet<Activity> Activities => Set<Activity>();

    public DbSet<ActivityItem> ActivityItems => Set<ActivityItem>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<ApplicationUser>(entity =>
        {
            entity.Property(user => user.DisplayName)
                .IsRequired()
                .HasMaxLength(100);

            entity.Property(user => user.Email)
                .IsRequired()
                .HasMaxLength(256);

            entity.HasIndex(user => user.NormalizedEmail)
                .IsUnique();
        });

        builder.ApplyConfigurationsFromAssembly(typeof(FitTrackDbContext).Assembly);
    }
}
