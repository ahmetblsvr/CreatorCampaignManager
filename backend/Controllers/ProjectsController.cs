using BizManager.Api.Data;
using BizManager.Api.Models;
using BizManager.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BizManager.Api.Controllers;

[ApiController]
[Route("api/projects")]
public class ProjectsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly AuditService _audit;

    public ProjectsController(AppDbContext db, AuditService audit)
    {
        _db = db;
        _audit = audit;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? search, [FromQuery] string? status)
    {
        var query = _db.Projects.AsQueryable();
        if (!string.IsNullOrWhiteSpace(status) && status != "Tümü")
        {
            query = query.Where(p => p.Status == status);
        }
        var list = await query.OrderByDescending(p => p.Id).ToListAsync();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var q = search.Trim().ToLowerInvariant();
            list = list.Where(p =>
                p.Name.ToLowerInvariant().Contains(q) ||
                p.Customer.ToLowerInvariant().Contains(q)).ToList();
        }
        return Ok(list);
    }

    [HttpGet("{id:long}")]
    public async Task<IActionResult> GetById(long id)
    {
        var item = await _db.Projects.FindAsync(id);
        return item is null ? NotFound(new { error = "Proje bulunamadı." }) : Ok(item);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] Project input)
    {
        if (string.IsNullOrWhiteSpace(input.Name) || string.IsNullOrWhiteSpace(input.Customer) || input.Budget <= 0)
        {
            return BadRequest(new { error = "Proje adı, müşteri ve 0'dan büyük bütçe zorunludur." });
        }

        var entity = new Project
        {
            Id = input.Id > 0 ? input.Id : DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
            Name = input.Name.Trim(),
            CustomerId = input.CustomerId,
            Customer = input.Customer.Trim(),
            Budget = input.Budget,
            Status = string.IsNullOrWhiteSpace(input.Status) ? "Planlama" : input.Status,
            Deadline = input.Deadline ?? string.Empty
        };

        _db.Projects.Add(entity);
        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "CREATE", "projects", entity.Id, $"Proje oluşturuldu: {entity.Name}");
        return StatusCode(201, entity);
    }

    [HttpPut("{id:long}")]
    public async Task<IActionResult> Update(long id, [FromBody] Project input)
    {
        var existing = await _db.Projects.FindAsync(id);
        if (existing is null) return NotFound(new { error = "Proje bulunamadı." });

        if (!string.IsNullOrWhiteSpace(input.Name)) existing.Name = input.Name.Trim();
        if (input.CustomerId is not null) existing.CustomerId = input.CustomerId;
        if (!string.IsNullOrWhiteSpace(input.Customer)) existing.Customer = input.Customer.Trim();
        if (input.Budget > 0) existing.Budget = input.Budget;
        if (!string.IsNullOrWhiteSpace(input.Status)) existing.Status = input.Status;
        if (input.Deadline is not null) existing.Deadline = input.Deadline;

        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "UPDATE", "projects", id, $"Proje güncellendi: {existing.Name} ({existing.Status})");
        return Ok(existing);
    }

    [HttpDelete("{id:long}")]
    public async Task<IActionResult> Delete(long id)
    {
        if (!AuditService.IsAdmin(User))
        {
            return StatusCode(403, new { error = "Silme işlemi için yönetici yetkisi gerekir." });
        }

        var existing = await _db.Projects.FindAsync(id);
        if (existing is null) return NotFound(new { error = "Proje bulunamadı." });

        _db.Projects.Remove(existing);
        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "DELETE", "projects", id, $"Proje silindi: {existing.Name}");
        return Ok(new { deleted = existing });
    }
}
