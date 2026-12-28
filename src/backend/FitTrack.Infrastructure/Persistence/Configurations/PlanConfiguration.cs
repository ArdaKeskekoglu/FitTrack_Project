using FitTrack.Domain.Plans;
using FitTrack.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FitTrack.Infrastructure.Persistence.Configurations;

public sealed class PlanConfiguration : IEntityTypeConfiguration<Plan>
{
    public void Configure(EntityTypeBuilder<Plan> builder)
    {
        builder.ToTable("Plans");

        builder.HasKey(plan => plan.Id);

        builder.Property(plan => plan.PlannedDate)
            .IsRequired();

        builder.Property(plan => plan.Status)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(plan => plan.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(plan => plan.Program)
            .WithMany()
            .HasForeignKey(plan => plan.ProgramId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(plan => new { plan.UserId, plan.PlannedDate });
        builder.HasIndex(plan => new { plan.ProgramId, plan.Status, plan.PlannedDate });
    }
}
