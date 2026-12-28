using BizManager.Api.Data;
using BizManager.Api.Models;
using BizManager.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BizManager.Api.Controllers;

[ApiController]
[Route("api/tasks")]
public class TasksController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly AuditService _audit;

    public TasksController(AppDbContext db, AuditService audit)
    {
        _db = db;
        _audit = audit;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? status, [FromQuery] string? priority)
    {
        var query = _db.Tasks.AsQueryable();
        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(t => t.Status == status);
        }
        if (!string.IsNullOrWhiteSpace(priority))
        {
            query = query.Where(t => t.Priority == priority);
        }
        return Ok(await query.OrderByDescending(t => t.Id).ToListAsync());
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] TaskItem input)
    {
        if (string.IsNullOrWhiteSpace(input.Title))
        {
            return BadRequest(new { error = "Görev başlığı zorunludur." });
        }

        var status = string.IsNullOrWhiteSpace(input.Status)
            ? (input.Completed ? "done" : "todo")
            : input.Status;
        var completed = status == "done" || input.Completed;

        var entity = new TaskItem
        {
            Id = input.Id > 0 ? input.Id : DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
            Title = input.Title.Trim(),
            Completed = completed,
            Status = completed ? "done" : status,
            Priority = string.IsNullOrWhiteSpace(input.Priority) ? "Orta" : input.Priority,
            ProjectId = input.ProjectId,
            DueDate = input.DueDate ?? string.Empty
        };

        _db.Tasks.Add(entity);
        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "CREATE", "tasks", entity.Id, $"Görev eklendi: {entity.Title}");
        return StatusCode(201, entity);
    }

    [HttpPut("{id:long}")]
    public async Task<IActionResult> Update(long id, [FromBody] TaskItem input)
    {
        var existing = await _db.Tasks.FindAsync(id);
        if (existing is null) return NotFound(new { error = "Görev bulunamadı." });

        if (!string.IsNullOrWhiteSpace(input.Title)) existing.Title = input.Title.Trim();
        if (!string.IsNullOrWhiteSpace(input.Priority)) existing.Priority = input.Priority;
        if (input.DueDate is not null) existing.DueDate = input.DueDate;
        existing.ProjectId = input.ProjectId;

        if (!string.IsNullOrWhiteSpace(input.Status))
        {
            existing.Status = input.Status;
            existing.Completed = input.Status == "done";
        }
        else
        {
            existing.Completed = input.Completed;
            existing.Status = existing.Completed ? "done" : (existing.Status == "done" ? "todo" : existing.Status);
        }

        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "UPDATE", "tasks", id, $"Görev güncellendi: {existing.Title} ({existing.Status})");
        return Ok(existing);
    }

    [HttpDelete("{id:long}")]
    public async Task<IActionResult> Delete(long id)
    {
        if (!AuditService.IsAdmin(User))
        {
            return StatusCode(403, new { error = "Silme işlemi için yönetici yetkisi gerekir." });
        }

        var existing = await _db.Tasks.FindAsync(id);
        if (existing is null) return NotFound(new { error = "Görev bulunamadı." });

        _db.Tasks.Remove(existing);
        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "DELETE", "tasks", id, $"Görev silindi: {existing.Title}");
        return Ok(new { deleted = existing });
    }
}
