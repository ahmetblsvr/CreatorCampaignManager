using System.Security.Claims;
using BizManager.Api.Data;
using BizManager.Api.Models;
using BizManager.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BizManager.Api.Controllers;

[ApiController]
[Route("api")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly AuthService _auth;
    private readonly AuditService _audit;

    public AuthController(AppDbContext db, AuthService auth, AuditService audit)
    {
        _db = db;
        _auth = auth;
        _audit = audit;
    }

    [HttpPost("auth/login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == email);
        if (user is null || !_auth.VerifyPassword(request.Password, user.PasswordHash))
        {
            return Unauthorized(new { error = "E-posta veya şifre hatalı." });
        }

        var token = _auth.CreateJwtToken(user);
        _db.AuditLogs.Add(new AuditLog
        {
            Id = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() + Random.Shared.Next(1, 999),
            UserName = user.Name,
            UserRole = user.Role,
            Action = "LOGIN",
            Entity = "auth",
            EntityId = user.Id.ToString(),
            Summary = $"{user.Name} oturum açtı.",
            CreatedAt = DateTime.UtcNow.ToString("O")
        });
        await _db.SaveChangesAsync();

        return Ok(new
        {
            token,
            user = new UserPublicDto
            {
                Id = user.Id,
                Name = user.Name,
                Email = user.Email,
                Role = user.Role,
                CreatedAt = user.CreatedAt
            }
        });
    }

    [HttpPost("auth/register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        var name = request.Name.Trim();
        var email = request.Email.Trim().ToLowerInvariant();
        var role = request.Role == "admin" ? "admin" : "member";

        if (string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(email) || request.Password.Length < 4)
        {
            return BadRequest(new { error = "Ad, e-posta ve en az 4 karakterli şifre zorunludur." });
        }

        if (await _db.Users.AnyAsync(u => u.Email.ToLower() == email))
        {
            return Conflict(new { error = "Bu e-posta adresi zaten kayıtlı." });
        }

        var user = new AppUser
        {
            Id = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
            Name = name,
            Email = email,
            PasswordHash = _auth.HashPassword(request.Password),
            Role = role,
            CreatedAt = DateTime.UtcNow.ToString("O")
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        var token = _auth.CreateJwtToken(user);
        await _audit.LogAsync(User, "REGISTER", "users", user.Id, $"Yeni kullanıcı kaydoldu: {user.Name} ({user.Role})");

        return StatusCode(201, new
        {
            token,
            user = new UserPublicDto
            {
                Id = user.Id,
                Name = user.Name,
                Email = user.Email,
                Role = user.Role,
                CreatedAt = user.CreatedAt
            }
        });
    }

    [HttpGet("auth/me")]
    public IActionResult Me()
    {
        if (User.Identity?.IsAuthenticated != true)
        {
            return Unauthorized(new { error = "Oturum geçersiz veya süresi dolmuş." });
        }

        return Ok(new
        {
            user = new
            {
                id = long.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : 0,
                name = User.FindFirstValue(ClaimTypes.Name) ?? "",
                email = User.FindFirstValue(ClaimTypes.Email) ?? "",
                role = User.FindFirstValue(ClaimTypes.Role) ?? "member"
            }
        });
    }

    [HttpGet("users")]
    public async Task<IActionResult> GetUsers()
    {
        var users = await _db.Users
            .OrderBy(u => u.Id)
            .Select(u => new UserPublicDto
            {
                Id = u.Id,
                Name = u.Name,
                Email = u.Email,
                Role = u.Role,
                CreatedAt = u.CreatedAt
            })
            .ToListAsync();
        return Ok(users);
    }

    [HttpPut("users/{id:long}")]
    public async Task<IActionResult> UpdateRole(long id, [FromBody] UpdateRoleRequest request)
    {
        if (!AuditService.IsAdmin(User))
        {
            return StatusCode(403, new { error = "Bu işlem için yönetici (admin) yetkisi gerekir." });
        }

        var user = await _db.Users.FindAsync(id);
        if (user is null) return NotFound(new { error = "Kullanıcı bulunamadı." });

        user.Role = request.Role == "admin" ? "admin" : "member";
        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "UPDATE", "users", id, $"{user.Name} rolü '{user.Role}' olarak güncellendi.");

        return Ok(new UserPublicDto
        {
            Id = user.Id,
            Name = user.Name,
            Email = user.Email,
            Role = user.Role,
            CreatedAt = user.CreatedAt
        });
    }
}
