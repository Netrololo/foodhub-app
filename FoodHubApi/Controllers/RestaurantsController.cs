using FoodHubApi.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FoodHubApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RestaurantsController : ControllerBase
{
    private readonly AppDbContext _db;

    public RestaurantsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var list = await _db.Restaurants
            .OrderBy(r => r.Id)
            .Select(r => new
            {
                r.Id,
                r.Name,
                r.DeliveryRadiusKm,
                r.IsOpen,
                DishesCount = _db.Dishes.Count(d => d.RestaurantId == r.Id && !d.IsInStopList)
            })
            .ToListAsync();

        return Ok(list);
    }

    [Authorize(Roles = "Admin")]
    [HttpPatch("{id}/toggle")]
    public async Task<IActionResult> ToggleOpen(int id)
    {
        var rest = await _db.Restaurants.FindAsync(id);
        if (rest == null) return NotFound();

        rest.IsOpen = !rest.IsOpen;
        await _db.SaveChangesAsync();

        return Ok(new { rest.Id, rest.IsOpen });
    }
}
