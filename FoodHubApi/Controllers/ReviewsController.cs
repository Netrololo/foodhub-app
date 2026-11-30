using FoodHubApi.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FoodHubApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ReviewsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ReviewsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetReviews()
    {
        var reviews = await _db.Reviews
            .OrderByDescending(r => r.CreatedAt)
            .Take(20)
            .ToListAsync();

        var avg = reviews.Count > 0 ? Math.Round(reviews.Average(r => r.Rating), 1) : 5.0;

        return Ok(new { averageRating = avg, totalReviews = reviews.Count, reviews });
    }

    public record CreateReviewRequest(Guid OrderId, string AuthorName, int Rating, string? Comment);

    [HttpPost]
    public async Task<IActionResult> CreateReview([FromBody] CreateReviewRequest req)
    {
        if (req.Rating < 1 || req.Rating > 5)
            return BadRequest(new { message = "Оценка должна быть от 1 до 5" });

        var review = new Review
        {
            OrderId = req.OrderId,
            AuthorName = string.IsNullOrWhiteSpace(req.AuthorName) ? "Клиент FoodHub" : req.AuthorName.Trim(),
            Rating = req.Rating,
            Comment = req.Comment?.Trim(),
            CreatedAt = DateTime.UtcNow
        };

        _db.Reviews.Add(review);
        await _db.SaveChangesAsync();

        return Ok(review);
    }
}
