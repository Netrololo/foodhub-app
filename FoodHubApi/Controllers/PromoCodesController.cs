using FoodHubApi.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FoodHubApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PromoCodesController : ControllerBase
{
    private readonly AppDbContext _db;

    public PromoCodesController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet("{code}")]
    public async Task<IActionResult> ValidateCode(string code)
    {
        var normalized = code.Trim().ToUpper();
        var promo = await _db.PromoCodes
            .FirstOrDefaultAsync(p => p.Code == normalized && p.IsActive);

        if (promo == null)
            return NotFound(new { message = "Промокод не найден или неактивен" });

        return Ok(new { promo.Code, promo.DiscountPercent });
    }

    [Authorize(Roles = "Admin")]
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var list = await _db.PromoCodes.OrderBy(p => p.Id).ToListAsync();
        return Ok(list);
    }

    public record CreatePromoRequest(string Code, int DiscountPercent);

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreatePromoRequest req)
    {
        var normalized = req.Code.Trim().ToUpper();
        if (string.IsNullOrWhiteSpace(normalized) || req.DiscountPercent < 1 || req.DiscountPercent > 90)
            return BadRequest(new { message = "Некорректные данные промокода" });

        if (await _db.PromoCodes.AnyAsync(p => p.Code == normalized))
            return BadRequest(new { message = "Такой промокод уже существует" });

        var promo = new PromoCode
        {
            Code = normalized,
            DiscountPercent = req.DiscountPercent,
            IsActive = true
        };

        _db.PromoCodes.Add(promo);
        await _db.SaveChangesAsync();
        return Ok(promo);
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var promo = await _db.PromoCodes.FindAsync(id);
        if (promo == null) return NotFound();

        _db.PromoCodes.Remove(promo);
        await _db.SaveChangesAsync();
        return Ok();
    }
}
