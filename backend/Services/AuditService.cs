using System.Security.Claims;
using BizManager.Api.Data;
using BizManager.Api.Models;

namespace BizManager.Api.Services;

public class AuditService
{
    private readonly AppDbContext _db;

    public AuditService(AppDbContext db)
    {
        _db = db;
    }

    public static (long Id, string Name, string Role) GetActor(ClaimsPrincipal? user)
    {
        var id = long.TryParse(user?.FindFirstValue(ClaimTypes.NameIdentifier), out var parsed) ? parsed : 0;
        var name = user?.FindFirstValue(ClaimTypes.Name) ?? "Sistem";
        var role = user?.FindFirstValue(ClaimTypes.Role) ?? "guest";
        return (id, name, role);
    }

    public static bool IsAdmin(ClaimsPrincipal? user)
    {
        if (user?.Identity?.IsAuthenticated != true) return false;
        return string.Equals(
            user.FindFirstValue(ClaimTypes.Role),
            "admin",
            StringComparison.OrdinalIgnoreCase
        );
    }

    public async Task LogAsync(ClaimsPrincipal? user, string action, string entity, object? entityId, string summary)
    {
        var (_, name, role) = GetActor(user);
        _db.AuditLogs.Add(new AuditLog
        {
            Id = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() + Random.Shared.Next(1, 999),
            UserName = name,
            UserRole = role,
            Action = action,
            Entity = entity,
            EntityId = entityId?.ToString() ?? string.Empty,
            Summary = summary,
            CreatedAt = DateTime.UtcNow.ToString("O")
        });
        await _db.SaveChangesAsync();
    }
}
