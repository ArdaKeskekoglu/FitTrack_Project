using FitTrack.Domain.Exercises;
using FitTrack.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FitTrack.Infrastructure.Persistence.Configurations;

public sealed class ExerciseConfiguration : IEntityTypeConfiguration<Exercise>
{
    public void Configure(EntityTypeBuilder<Exercise> builder)
    {
        builder.ToTable("Exercises");

        builder.HasKey(exercise => exercise.Id);

        builder.Property(exercise => exercise.Name)
            .IsRequired()
            .HasMaxLength(Exercise.MaxNameLength);

        builder.Property(exercise => exercise.Description)
            .IsRequired()
            .HasMaxLength(Exercise.MaxDescriptionLength);

        builder.HasOne(exercise => exercise.Category)
            .WithMany()
            .HasForeignKey(exercise => exercise.CategoryId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(exercise => exercise.OwnerId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(exercise => exercise.CategoryId);
        builder.HasIndex(exercise => exercise.OwnerId);
    }
}
