using System.Text.Json;
using FoodHubApi.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FoodHubApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class OrdersController : ControllerBase
{
    private readonly AppDbContext _db;

    public OrdersController(AppDbContext db)
    {
        _db = db;
    }

    public record OrderItemDto(int DishId, string? ParticipantName, List<string> Modifiers, int Quantity, decimal ItemPrice);
    public record CreateOrderRequest(
        string CustomerName,
        string? CustomerEmail,
        string Phone,
        string DeliveryAddress,
        string? Comment,
        string PaymentMethod,
        bool IsGroupCart,
        decimal TotalAmount,
        int UsedBonusPoints,
        List<OrderItemDto> Items
    );

    [HttpPost]
    public async Task<IActionResult> CreateOrder([FromBody] CreateOrderRequest req)
    {
        if (req.Items == null || req.Items.Count == 0)
            return BadRequest(new { message = "Корзина пуста" });

        var pastSpent = await _db.Orders
            .Where(o => o.Status != "Cancelled" && o.Status != "Draft")
            .SumAsync(o => o.TotalAmount);

        decimal cashbackRate = pastSpent >= 3000 ? 0.10m : pastSpent >= 1500 ? 0.07m : 0.05m;
        int earnedBonus = (int)Math.Round(req.TotalAmount * cashbackRate);
        int? updatedBonus = null;

        if (!string.IsNullOrWhiteSpace(req.CustomerEmail))
        {
            var email = req.CustomerEmail.Trim().ToLower();
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email);
            if (user != null)
            {
                var toSpend = Math.Max(0, Math.Min(user.BonusPoints, req.UsedBonusPoints));
                user.BonusPoints = user.BonusPoints - toSpend + earnedBonus;
                updatedBonus = user.BonusPoints;
            }
        }

        var order = new Order
        {
            Id = Guid.NewGuid(),
            RestaurantId = 1,
            IsGroupCart = req.IsGroupCart,
            ShareToken = req.IsGroupCart ? Guid.NewGuid().ToString("N")[..8] : null,
            Status = "Created",
            TotalAmount = req.TotalAmount,
            CreatedAt = DateTime.UtcNow,
            PaymentMethod = req.PaymentMethod,
            Comment = $"Клиент: {req.CustomerName} ({req.Phone}) | Адрес: {req.DeliveryAddress}" +
                      (req.UsedBonusPoints > 0 ? $" | Списано бонусов: {req.UsedBonusPoints} ₽" : "") +
                      (string.IsNullOrWhiteSpace(req.Comment) ? "" : $" | {req.Comment}")
        };

        foreach (var item in req.Items)
        {
            order.Items.Add(new OrderItem
            {
                OrderId = order.Id,
                DishId = item.DishId,
                ParticipantName = item.ParticipantName,
                SelectedModifiers = JsonSerializer.Serialize(item.Modifiers),
                Quantity = item.Quantity,
                ItemPrice = item.ItemPrice
            });
        }

        _db.Orders.Add(order);
        await _db.SaveChangesAsync();

        return Ok(new
        {
            orderId = order.Id,
            shortNumber = order.Id.ToString()[..8].ToUpper(),
            status = order.Status,
            totalAmount = order.TotalAmount,
            earnedBonus,
            updatedBonus
        });
    }

    [HttpGet]
    public async Task<IActionResult> GetOrders()
    {
        var dishMap = await _db.Dishes.ToDictionaryAsync(
            d => d.Id,
            d => new { d.Name, ImageUrl = string.IsNullOrEmpty(d.ImageUrl) ? "/images/burger.jpg" : d.ImageUrl }
        );

        var rawOrders = await _db.Orders
            .Include(o => o.Items)
            .Where(o => o.Status != "Draft")
            .OrderByDescending(o => o.CreatedAt)
            .Take(30)
            .ToListAsync();

        var orders = rawOrders.Select(o => new
        {
            o.Id,
            ShortNumber = o.Id.ToString()[..8].ToUpper(),
            o.Status,
            o.TotalAmount,
            o.PaymentMethod,
            o.Comment,
            o.IsGroupCart,
            o.CreatedAt,
            ItemsCount = o.Items.Sum(i => i.Quantity),
            Items = o.Items.Select(i =>
            {
                var info = dishMap.GetValueOrDefault(i.DishId);
                List<string> mods;
                try { mods = JsonSerializer.Deserialize<List<string>>(i.SelectedModifiers) ?? new(); }
                catch { mods = new(); }

                return new
                {
                    i.DishId,
                    DishName = info?.Name ?? $"Блюдо #{i.DishId}",
                    ImageUrl = info?.ImageUrl ?? "/images/burger.jpg",
                    i.ParticipantName,
                    Modifiers = mods,
                    i.Quantity,
                    i.ItemPrice
                };
            }).ToList()
        });

        return Ok(orders);
    }

    [HttpPatch("{id}/cancel")]
    public async Task<IActionResult> CancelOrder(Guid id)
    {
        var order = await _db.Orders.FindAsync(id);
        if (order == null) return NotFound();

        if (order.Status != "Created")
            return BadRequest(new { message = "Отменить можно только заказ в статусе «Принят»" });

        order.Status = "Cancelled";
        await _db.SaveChangesAsync();

        return Ok(new { order.Id, order.Status });
    }

    [HttpPatch("{id}/advance")]
    public async Task<IActionResult> AdvanceOrderDemo(Guid id)
    {
        var order = await _db.Orders.FindAsync(id);
        if (order == null) return NotFound();

        order.Status = order.Status switch
        {
            "Created" => "Cooking",
            "Cooking" => "Delivering",
            "Delivering" => "Delivered",
            _ => order.Status
        };

        await _db.SaveChangesAsync();
        return Ok(new { order.Id, order.Status });
    }

    public record UpdateStatusRequest(string Status);

    [Authorize(Roles = "Admin")]
    [HttpPatch("{id}/status")]
    public async Task<IActionResult> UpdateStatus(Guid id, [FromBody] UpdateStatusRequest req)
    {
        var order = await _db.Orders.FindAsync(id);
        if (order == null) return NotFound();

        order.Status = req.Status;
        await _db.SaveChangesAsync();

        return Ok(new { order.Id, order.Status });
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("cancelled")]
    public async Task<IActionResult> ClearCancelled()
    {
        var cancelled = await _db.Orders
            .Include(o => o.Items)
            .Where(o => o.Status == "Cancelled")
            .ToListAsync();

        if (cancelled.Count == 0)
            return Ok(new { deleted = 0 });

        _db.Orders.RemoveRange(cancelled);
        await _db.SaveChangesAsync();

        return Ok(new { deleted = cancelled.Count });
    }
}
