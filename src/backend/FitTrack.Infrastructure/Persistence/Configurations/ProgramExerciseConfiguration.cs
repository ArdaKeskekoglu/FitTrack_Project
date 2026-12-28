using FitTrack.Domain.Programs;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FitTrack.Infrastructure.Persistence.Configurations;

public sealed class ProgramExerciseConfiguration : IEntityTypeConfiguration<ProgramExercise>
{
    public void Configure(EntityTypeBuilder<ProgramExercise> builder)
    {
        builder.ToTable("ProgramExercises");

        builder.HasKey(item => new { item.ProgramId, item.ExerciseId });

        builder.Property(item => item.SortOrder)
            .IsRequired();

        builder.HasOne(item => item.Exercise)
            .WithMany()
            .HasForeignKey(item => item.ExerciseId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(item => new { item.ProgramId, item.SortOrder });
    }
}
