using FoodHubApi.Models;
using Microsoft.EntityFrameworkCore;

namespace FoodHubApi.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Restaurant> Restaurants => Set<Restaurant>();
    public DbSet<Dish> Dishes => Set<Dish>();
    public DbSet<Modifier> Modifiers => Set<Modifier>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<User> Users => Set<User>();
    public DbSet<Review> Reviews => Set<Review>();
    public DbSet<PromoCode> PromoCodes => Set<PromoCode>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {

        modelBuilder.Entity<User>(e =>
{
    e.ToTable("users");
    e.Property(x => x.Id).HasColumnName("id");
    e.Property(x => x.Name).HasColumnName("name");
    e.Property(x => x.Email).HasColumnName("email");
    e.Property(x => x.PasswordHash).HasColumnName("password_hash");
    e.Property(x => x.Role).HasColumnName("role");
    e.Property(x => x.BonusPoints).HasColumnName("bonus_points");
});

        modelBuilder.Entity<Restaurant>(e =>
        {
            e.ToTable("restaurants");
            e.Property(x => x.Id).HasColumnName("id");
            e.Property(x => x.Name).HasColumnName("name");
            e.Property(x => x.DeliveryRadiusKm).HasColumnName("delivery_radius_km");
            e.Property(x => x.IsOpen).HasColumnName("is_open");
        });

        modelBuilder.Entity<Dish>(e =>
        {
            e.ToTable("dishes");
            e.Property(x => x.Id).HasColumnName("id");
            e.Property(x => x.RestaurantId).HasColumnName("restaurant_id");
            e.Property(x => x.Name).HasColumnName("name");
            e.Property(x => x.Description).HasColumnName("description");
            e.Property(x => x.BasePrice).HasColumnName("base_price");
            e.Property(x => x.Calories).HasColumnName("calories");
            e.Property(x => x.Proteins).HasColumnName("proteins");
            e.Property(x => x.Fats).HasColumnName("fats");
            e.Property(x => x.Carbs).HasColumnName("carbs");
            e.Property(x => x.Allergens).HasColumnName("allergens");
            e.Property(x => x.IsInStopList).HasColumnName("is_in_stop_list");
            e.Property(x => x.Category).HasColumnName("category");
            e.Property(x => x.ImageUrl).HasColumnName("image_url");

            e.HasMany(d => d.Modifiers)
                .WithOne()
                .HasForeignKey(m => m.DishId);
        });

        modelBuilder.Entity<Modifier>(e =>
        {
            e.ToTable("modifiers");
            e.Property(x => x.Id).HasColumnName("id");
            e.Property(x => x.DishId).HasColumnName("dish_id");
            e.Property(x => x.Name).HasColumnName("name");
            e.Property(x => x.PriceDelta).HasColumnName("price_delta");
            e.Property(x => x.IsRemoval).HasColumnName("is_removal");
        });

        modelBuilder.Entity<Order>(e =>
        {
            e.ToTable("orders");
            e.Property(x => x.Id).HasColumnName("id");
            e.Property(x => x.UserId).HasColumnName("user_id");
            e.Property(x => x.RestaurantId).HasColumnName("restaurant_id");
            e.Property(x => x.IsGroupCart).HasColumnName("is_group_cart");
            e.Property(x => x.ShareToken).HasColumnName("share_token");
            e.Property(x => x.Status).HasColumnName("status");
            e.Property(x => x.TotalAmount).HasColumnName("total_amount");
            e.Property(x => x.CreatedAt).HasColumnName("created_at");
            e.Property(x => x.Comment).HasColumnName("comment");
            e.Property(x => x.PaymentMethod).HasColumnName("payment_method");

            e.HasMany(o => o.Items)
                .WithOne()
                .HasForeignKey(i => i.OrderId);
        });

        modelBuilder.Entity<OrderItem>(e =>
        {
            e.ToTable("order_items");
            e.Property(x => x.Id).HasColumnName("id");
            e.Property(x => x.OrderId).HasColumnName("order_id");
            e.Property(x => x.DishId).HasColumnName("dish_id");
            e.Property(x => x.ParticipantName).HasColumnName("participant_name");
            e.Property(x => x.SelectedModifiers).HasColumnName("selected_modifiers").HasColumnType("jsonb");
            e.Property(x => x.Quantity).HasColumnName("quantity");
            e.Property(x => x.ItemPrice).HasColumnName("item_price");
        });

        modelBuilder.Entity<Review>(e =>
        {
            e.ToTable("reviews");
            e.Property(x => x.Id).HasColumnName("id");
            e.Property(x => x.OrderId).HasColumnName("order_id");
            e.Property(x => x.AuthorName).HasColumnName("author_name");
            e.Property(x => x.Rating).HasColumnName("rating");
            e.Property(x => x.Comment).HasColumnName("comment");
            e.Property(x => x.CreatedAt).HasColumnName("created_at");
        });

        modelBuilder.Entity<PromoCode>(e =>
        {
            e.ToTable("promocodes");
            e.Property(x => x.Id).HasColumnName("id");
            e.Property(x => x.Code).HasColumnName("code");
            e.Property(x => x.DiscountPercent).HasColumnName("discount_percent");
            e.Property(x => x.IsActive).HasColumnName("is_active");
        });
    }
}

public class Restaurant
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal DeliveryRadiusKm { get; set; }
    public bool IsOpen { get; set; }
}

public class Dish
{
    public int Id { get; set; }
    public int RestaurantId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal BasePrice { get; set; }
    public int? Calories { get; set; }
    public decimal? Proteins { get; set; }
    public decimal? Fats { get; set; }
    public decimal? Carbs { get; set; }
    public string[]? Allergens { get; set; }
    public bool IsInStopList { get; set; }
    public string? Category { get; set; }
    public string? ImageUrl { get; set; }
    public List<Modifier> Modifiers { get; set; } = new();
}

public class Modifier
{
    public int Id { get; set; }
    public int DishId { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal PriceDelta { get; set; }
    public bool IsRemoval { get; set; }
}

public class Order
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid? UserId { get; set; }
    public int RestaurantId { get; set; } = 1;
    public bool IsGroupCart { get; set; }
    public string? ShareToken { get; set; }
    public string Status { get; set; } = "Created";
    public decimal TotalAmount { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string? Comment { get; set; }
    public string? PaymentMethod { get; set; }
    public List<OrderItem> Items { get; set; } = new();
}

public class OrderItem
{
    public int Id { get; set; }
    public Guid OrderId { get; set; }
    public int DishId { get; set; }
    public string? ParticipantName { get; set; }
    public string SelectedModifiers { get; set; } = "[]";
    public int Quantity { get; set; } = 1;
    public decimal ItemPrice { get; set; }
}

public class Review
{
    public int Id { get; set; }
    public Guid OrderId { get; set; }
    public string AuthorName { get; set; } = string.Empty;
    public int Rating { get; set; }
    public string? Comment { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class PromoCode
{
    public int Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public int DiscountPercent { get; set; }
    public bool IsActive { get; set; } = true;
}
