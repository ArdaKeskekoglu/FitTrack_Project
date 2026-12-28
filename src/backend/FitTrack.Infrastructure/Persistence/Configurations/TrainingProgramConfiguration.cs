using FitTrack.Domain.Programs;
using FitTrack.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FitTrack.Infrastructure.Persistence.Configurations;

public sealed class TrainingProgramConfiguration : IEntityTypeConfiguration<TrainingProgram>
{
    public void Configure(EntityTypeBuilder<TrainingProgram> builder)
    {
        builder.ToTable("Programs");

        builder.HasKey(program => program.Id);

        builder.Property(program => program.Name)
            .IsRequired()
            .HasMaxLength(TrainingProgram.MaxNameLength);

        builder.Property(program => program.IsArchived)
            .IsRequired();

        builder.Property(program => program.CreatedAtUtc)
            .IsRequired();

        builder.Property(program => program.UpdatedAtUtc)
            .IsRequired();

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(program => program.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasMany(program => program.Exercises)
            .WithOne()
            .HasForeignKey(item => item.ProgramId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.Navigation(program => program.Exercises)
            .UsePropertyAccessMode(PropertyAccessMode.Field);

        builder.HasIndex(program => new { program.UserId, program.IsArchived });
    }
}
