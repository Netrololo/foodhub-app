using System.Text.Json;
using FoodHubApi.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FoodHubApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class GroupCartController : ControllerBase
{
    private readonly AppDbContext _db;

    public GroupCartController(AppDbContext db)
    {
        _db = db;
    }

    public record AddGroupItemRequest(int DishId, string ParticipantName, List<string>? Modifiers, decimal UnitPrice);
    public record GroupCheckoutRequest(string CustomerName, string Phone, string DeliveryAddress, string PaymentMethod, string? Comment);

    [HttpPost]
    public async Task<IActionResult> CreateGroupCart()
    {
        var token = Guid.NewGuid().ToString("N")[..8];
        var order = new Order
        {
            Id = Guid.NewGuid(),
            RestaurantId = 1,
            IsGroupCart = true,
            ShareToken = token,
            Status = "Draft",
            TotalAmount = 0,
            CreatedAt = DateTime.UtcNow
        };

        _db.Orders.Add(order);
        await _db.SaveChangesAsync();

        return Ok(new { shareToken = token, orderId = order.Id });
    }

    [HttpGet("{token}")]
    public async Task<IActionResult> GetGroupCart(string token)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.ShareToken == token);

        if (order == null)
            return NotFound(new { message = "Совместная корзина не найдена" });

        var dishMap = await _db.Dishes.ToDictionaryAsync(
            d => d.Id,
            d => new { d.Name, ImageUrl = string.IsNullOrEmpty(d.ImageUrl) ? "/images/burger.jpg" : d.ImageUrl }
        );

        var items = order.Items.Select(i =>
        {
            var info = dishMap.GetValueOrDefault(i.DishId);
            List<string> mods;
            try { mods = JsonSerializer.Deserialize<List<string>>(i.SelectedModifiers) ?? new(); }
            catch { mods = new(); }

            return new
            {
                i.Id,
                i.DishId,
                DishName = info?.Name ?? $"Блюдо #{i.DishId}",
                ImageUrl = info?.ImageUrl ?? "/images/burger.jpg",
                ParticipantName = i.ParticipantName ?? "Участник",
                Modifiers = mods,
                i.Quantity,
                i.ItemPrice
            };
        }).ToList();

        return Ok(new
        {
            order.Id,
            order.ShareToken,
            order.Status,
            order.TotalAmount,
            Items = items
        });
    }

    [HttpPost("{token}/items")]
    public async Task<IActionResult> AddItem(string token, [FromBody] AddGroupItemRequest req)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.ShareToken == token && o.Status == "Draft");

        if (order == null)
            return NotFound(new { message = "Корзина уже оформлена или не найдена" });

        var participant = string.IsNullOrWhiteSpace(req.ParticipantName) ? "Гость" : req.ParticipantName.Trim();
        var modsJson = JsonSerializer.Serialize(req.Modifiers ?? new List<string>());

        var existing = order.Items.FirstOrDefault(i =>
            i.DishId == req.DishId && i.ParticipantName == participant && i.SelectedModifiers == modsJson);

        if (existing != null)
        {
            existing.Quantity += 1;
        }
        else
        {
            order.Items.Add(new OrderItem
            {
                OrderId = order.Id,
                DishId = req.DishId,
                ParticipantName = participant,
                SelectedModifiers = modsJson,
                Quantity = 1,
                ItemPrice = req.UnitPrice
            });
        }

        order.TotalAmount = order.Items.Sum(i => i.ItemPrice * i.Quantity);
        await _db.SaveChangesAsync();

        return Ok(new { totalAmount = order.TotalAmount });
    }

    [HttpDelete("{token}/items/{itemId}")]
    public async Task<IActionResult> RemoveItem(string token, int itemId)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.ShareToken == token && o.Status == "Draft");

        if (order == null) return NotFound();

        var item = order.Items.FirstOrDefault(i => i.Id == itemId);
        if (item != null)
        {
            order.Items.Remove(item);
            order.TotalAmount = order.Items.Sum(i => i.ItemPrice * i.Quantity);
            await _db.SaveChangesAsync();
        }

        return Ok(new { totalAmount = order.TotalAmount });
    }

    [HttpPost("{token}/checkout")]
    public async Task<IActionResult> Checkout(string token, [FromBody] GroupCheckoutRequest req)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.ShareToken == token && o.Status == "Draft");

        if (order == null || order.Items.Count == 0)
            return BadRequest(new { message = "Корзина пуста или уже оформлена" });

        order.Status = "Created";
        order.PaymentMethod = req.PaymentMethod;
        order.Comment = $"[Совместный заказ] Клиент: {req.CustomerName} ({req.Phone}) | Адрес: {req.DeliveryAddress}" +
                        (string.IsNullOrWhiteSpace(req.Comment) ? "" : $" | Комментарий: {req.Comment}");

        await _db.SaveChangesAsync();

        return Ok(new
        {
            orderId = order.Id,
            shortNumber = order.Id.ToString()[..8].ToUpper(),
            totalAmount = order.TotalAmount
        });
    }
}
