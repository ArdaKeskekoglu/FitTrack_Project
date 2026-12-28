using FitTrack.Domain.Activities;
using FitTrack.Domain.Plans;
using FitTrack.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FitTrack.Infrastructure.Persistence.Configurations;

public sealed class ActivityConfiguration : IEntityTypeConfiguration<Activity>
{
    public void Configure(EntityTypeBuilder<Activity> builder)
    {
        builder.ToTable("Activities");

        builder.HasKey(activity => activity.Id);

        builder.Property(activity => activity.ActivityDate)
            .IsRequired();

        builder.Property(activity => activity.TitleSnapshot)
            .IsRequired()
            .HasMaxLength(Activity.MaxTitleLength);

        builder.Property(activity => activity.Notes)
            .IsRequired()
            .HasMaxLength(Activity.MaxNotesLength);

        builder.Property(activity => activity.CreatedAtUtc)
            .IsRequired();

        builder.Property(activity => activity.UpdatedAtUtc)
            .IsRequired();

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(activity => activity.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<Plan>()
            .WithOne()
            .HasForeignKey<Activity>(activity => activity.PlanId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasMany(activity => activity.Items)
            .WithOne()
            .HasForeignKey(item => item.ActivityId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.Navigation(activity => activity.Items)
            .UsePropertyAccessMode(PropertyAccessMode.Field);

        builder.HasIndex(activity => activity.PlanId)
            .IsUnique()
            .HasFilter("\"PlanId\" IS NOT NULL");

        builder.HasIndex(activity => new { activity.UserId, activity.ActivityDate });
    }
}
