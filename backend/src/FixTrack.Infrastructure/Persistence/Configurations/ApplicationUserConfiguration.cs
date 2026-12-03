using FixTrack.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FixTrack.Infrastructure.Persistence.Configurations;

public class ApplicationUserConfiguration : IEntityTypeConfiguration<ApplicationUser>
{
    public void Configure(EntityTypeBuilder<ApplicationUser> builder)
    {
        builder.Property(x => x.FullName)
            .IsRequired()
            .HasMaxLength(150);

        // Varsayılan değer (true) C# tarafında verilir; burada HasDefaultValue kullanılmaz.
        // bool için HasDefaultValue(true) kullanılırsa EF, false değerini "ayarlanmamış" sanıp
        // INSERT'e hiç eklemez ve pasif kullanıcı oluşturulamaz.
        builder.Property(x => x.IsActive)
            .IsRequired();
    }
}
