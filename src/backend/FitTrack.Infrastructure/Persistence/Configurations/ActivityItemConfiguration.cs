using FitTrack.Domain.Activities;
using FitTrack.Domain.Exercises;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FitTrack.Infrastructure.Persistence.Configurations;

public sealed class ActivityItemConfiguration : IEntityTypeConfiguration<ActivityItem>
{
    public void Configure(EntityTypeBuilder<ActivityItem> builder)
    {
        builder.ToTable("ActivityItems");

        builder.HasKey(item => item.Id);

        builder.Property(item => item.ExerciseNameSnapshot)
            .IsRequired()
            .HasMaxLength(ActivityItem.MaxSnapshotLength);

        builder.Property(item => item.CategorySnapshot)
            .IsRequired()
            .HasMaxLength(ActivityItem.MaxSnapshotLength);

        builder.Property(item => item.SortOrder)
            .IsRequired();

        builder.HasOne<Exercise>()
            .WithMany()
            .HasForeignKey(item => item.ExerciseId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(item => new { item.ActivityId, item.SortOrder });
    }
}
