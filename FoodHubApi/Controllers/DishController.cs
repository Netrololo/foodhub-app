using FoodHubApi.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FoodHubApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DishController : ControllerBase
{
    private readonly AppDbContext _db;

    public DishController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAllDishes(
        [FromQuery] string? category,
        [FromQuery] string? search,
        [FromQuery] int? restaurantId,
        [FromQuery] bool includeStopList = false)
    {
        var query = _db.Dishes.AsQueryable();

        if (!includeStopList)
            query = query.Where(d => !d.IsInStopList);

        if (restaurantId.HasValue && restaurantId.Value > 0)
            query = query.Where(d => d.RestaurantId == restaurantId.Value);

        if (!string.IsNullOrWhiteSpace(category) && category != "Все")
            query = query.Where(d => d.Category == category);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(d => d.Name.ToLower().Contains(term) ||
                                     (d.Description != null && d.Description.ToLower().Contains(term)));
        }

        var dishes = await query
            .OrderBy(d => d.Id)
            .Select(d => new
            {
                d.Id,
                d.RestaurantId,
                d.Name,
                d.Description,
                d.BasePrice,
                Category = d.Category ?? "Бургеры",
                ImageUrl = string.IsNullOrEmpty(d.ImageUrl) ? "/images/burger.jpg" : d.ImageUrl,
                d.Calories,
                d.Proteins,
                d.Fats,
                d.Carbs,
                Allergens = d.Allergens ?? Array.Empty<string>(),
                d.IsInStopList
            })
            .ToListAsync();

        return Ok(dishes);
    }

    [HttpGet("{id}/modifiers")]
    public async Task<IActionResult> GetDishModifiers(int id)
    {
        var dish = await _db.Dishes
            .Include(d => d.Modifiers)
            .FirstOrDefaultAsync(d => d.Id == id);

        if (dish == null)
            return NotFound(new { message = "Блюдо не найдено" });

        return Ok(new
        {
            DishId = dish.Id,
            RestaurantId = dish.RestaurantId,
            Name = dish.Name,
            Description = dish.Description,
            ImageUrl = string.IsNullOrEmpty(dish.ImageUrl) ? "/images/burger.jpg" : dish.ImageUrl,
            BasePrice = dish.BasePrice,
            Calories = dish.Calories,
            Proteins = dish.Proteins,
            Fats = dish.Fats,
            Carbs = dish.Carbs,
            Allergens = dish.Allergens ?? Array.Empty<string>(),
            Modifiers = dish.Modifiers.Select(m => new
            {
                Id = m.Id.ToString(),
                Name = m.Name,
                Price = m.PriceDelta,
                IsDefault = m.IsRemoval
            }).ToList()
        });
    }

    public record ModifierDto(string Name, decimal PriceDelta, bool IsRemoval);
    public record CreateDishRequest(
        string Name,
        decimal BasePrice,
        string Category,
        string Description,
        string ImageUrl,
        int RestaurantId = 1,
        List<ModifierDto>? Modifiers = null
    );

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<IActionResult> CreateDish([FromBody] CreateDishRequest req)
    {
        var dish = new Dish
        {
            RestaurantId = req.RestaurantId > 0 ? req.RestaurantId : 1,
            Name = req.Name.Trim(),
            BasePrice = req.BasePrice,
            Category = string.IsNullOrWhiteSpace(req.Category) ? "Бургеры" : req.Category.Trim(),
            Description = req.Description.Trim(),
            ImageUrl = string.IsNullOrWhiteSpace(req.ImageUrl) ? "/images/burger.jpg" : req.ImageUrl.Trim(),
            Allergens = Array.Empty<string>()
        };

        if (req.Modifiers != null)
        {
            foreach (var m in req.Modifiers.Where(x => !string.IsNullOrWhiteSpace(x.Name)))
            {
                dish.Modifiers.Add(new Modifier
                {
                    Name = m.Name.Trim(),
                    PriceDelta = m.PriceDelta,
                    IsRemoval = m.IsRemoval
                });
            }
        }

        _db.Dishes.Add(dish);
        await _db.SaveChangesAsync();

        return Ok(dish);
    }

        [Authorize(Roles = "Admin")]
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateDish(int id, [FromBody] CreateDishRequest req)
    {
        var dish = await _db.Dishes.FindAsync(id);
        if (dish == null) return NotFound();

        dish.Name = req.Name.Trim();
        dish.BasePrice = req.BasePrice;
        dish.Category = string.IsNullOrWhiteSpace(req.Category) ? dish.Category : req.Category.Trim();
        dish.Description = req.Description.Trim();
        if (!string.IsNullOrWhiteSpace(req.ImageUrl))
            dish.ImageUrl = req.ImageUrl.Trim();
        if (req.RestaurantId > 0)
            dish.RestaurantId = req.RestaurantId;

        await _db.SaveChangesAsync();
        return Ok(dish);
    }

    [Authorize(Roles = "Admin")]
    [HttpPatch("{id}/stoplist")]
    public async Task<IActionResult> ToggleStopList(int id)
    {
        var dish = await _db.Dishes.FindAsync(id);
        if (dish == null) return NotFound();

        dish.IsInStopList = !dish.IsInStopList;
        await _db.SaveChangesAsync();

        return Ok(new { dish.Id, dish.IsInStopList });
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteDish(int id)
    {
        var dish = await _db.Dishes.FindAsync(id);
        if (dish == null) return NotFound();

        _db.Dishes.Remove(dish);
        await _db.SaveChangesAsync();
        return Ok(new { message = "Блюдо удалено" });
    }
}
