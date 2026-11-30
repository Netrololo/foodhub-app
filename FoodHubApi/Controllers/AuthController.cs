using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using FoodHubApi.Data;
using FoodHubApi.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace FoodHubApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;

    public AuthController(AppDbContext db, IConfiguration config)
    {
        _db = db;
        _config = config;
    }

    public record RegisterRequest(string Name, string Email, string Password);
    public record LoginRequest(string Email, string Password);

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Password))
            return BadRequest(new { message = "Email и пароль обязательны" });

        var email = req.Email.Trim().ToLower();
        if (await _db.Users.AnyAsync(u => u.Email == email))
            return BadRequest(new { message = "Пользователь с таким Email уже зарегистрирован" });

        var role = email == "admin@foodhub.ru" ? "Admin" : "User";

        var user = new User
        {
            Name = string.IsNullOrWhiteSpace(req.Name) ? "Клиент FoodHub" : req.Name.Trim(),
            Email = email,
            PasswordHash = HashPassword(req.Password),
            Role = role,
            BonusPoints = 100
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        var token = GenerateJwtToken(user);
        return Ok(new { token, name = user.Name, email = user.Email, role = user.Role, bonusPoints = user.BonusPoints });
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest req)
    {
        var email = req.Email.Trim().ToLower();
        var hash = HashPassword(req.Password);

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email && u.PasswordHash == hash);
        if (user == null)
            return Unauthorized(new { message = "Неверный Email или пароль" });

        var token = GenerateJwtToken(user);
        return Ok(new { token, name = user.Name, email = user.Email, role = user.Role, bonusPoints = user.BonusPoints });
    }

    [HttpGet("bonus/{email}")]
    public async Task<IActionResult> GetBonus(string email)
    {
        var normalized = email.Trim().ToLower();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == normalized);
        if (user == null) return NotFound();

        return Ok(new { bonusPoints = user.BonusPoints });
    }

    private static string HashPassword(string password)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes("FoodHub_Salt_" + password));
        return Convert.ToHexString(bytes);
    }

    private string GenerateJwtToken(User user)
    {
        var secret = _config["Jwt:Key"] ?? "FoodHub_SuperSecret_Jwt_Key_2026_32CharsMinimum!";
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.Name),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Role, user.Role)
        };

        var token = new JwtSecurityToken(
            issuer: "FoodHubApi",
            audience: "FoodHubClient",
            claims: claims,
            expires: DateTime.UtcNow.AddDays(7),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
