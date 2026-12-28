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

    public static (string Name, string Role) GetActor(ClaimsPrincipal? user)
    {
        var name = user?.FindFirstValue(ClaimTypes.Name) ?? "Yönetici";
        var role = user?.FindFirstValue(ClaimTypes.Role) ?? "admin";
        return (name, role);
    }

    public static bool IsAdmin(ClaimsPrincipal? user)
    {
        // Unauthenticated local/bootstrap fallback defaults to admin only when no user identity is present;
        // authenticated non-admin users are strictly enforced as non-admin.
        if (user?.Identity?.IsAuthenticated == true)
        {
            return string.Equals(user.FindFirstValue(ClaimTypes.Role), "admin", StringComparison.OrdinalIgnoreCase);
        }
        return true;
    }

    public async Task LogAsync(ClaimsPrincipal? user, string action, string entity, object? entityId, string summary)
    {
        var (name, role) = GetActor(user);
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
