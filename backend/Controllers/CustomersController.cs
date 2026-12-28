using BizManager.Api.Data;
using BizManager.Api.Models;
using BizManager.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BizManager.Api.Controllers;

[ApiController]
[Route("api")]
public class CustomersController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly AuditService _audit;

    public CustomersController(AppDbContext db, AuditService audit)
    {
        _db = db;
        _audit = audit;
    }

    [HttpGet("customers")]
    public async Task<IActionResult> GetCustomers([FromQuery] string? search, [FromQuery] string? status)
    {
        var query = _db.Customers.AsQueryable();
        if (!string.IsNullOrWhiteSpace(status) && status != "Tümü")
        {
            query = query.Where(c => c.Status == status);
        }
        var list = await query.OrderByDescending(c => c.Id).ToListAsync();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var q = search.Trim().ToLowerInvariant();
            list = list.Where(c =>
                c.Name.ToLowerInvariant().Contains(q) ||
                c.Company.ToLowerInvariant().Contains(q) ||
                c.Email.ToLowerInvariant().Contains(q)).ToList();
        }
        return Ok(list);
    }

    [HttpGet("customers/{id:long}")]
    public async Task<IActionResult> GetCustomer(long id)
    {
        var customer = await _db.Customers.FindAsync(id);
        return customer is null ? NotFound(new { error = "Müşteri bulunamadı." }) : Ok(customer);
    }

    [HttpPost("customers")]
    public async Task<IActionResult> CreateCustomer([FromBody] Customer input)
    {
        if (string.IsNullOrWhiteSpace(input.Name) || string.IsNullOrWhiteSpace(input.Company))
        {
            return BadRequest(new { error = "Müşteri adı ve şirket adı zorunludur." });
        }

        var entity = new Customer
        {
            Id = input.Id > 0 ? input.Id : DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
            Name = input.Name.Trim(),
            Company = input.Company.Trim(),
            Email = (input.Email ?? "").Trim(),
            Phone = (input.Phone ?? "").Trim(),
            Status = string.IsNullOrWhiteSpace(input.Status) ? "Aktif" : input.Status,
            CreatedAt = DateTime.UtcNow.ToString("O")
        };

        _db.Customers.Add(entity);
        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "CREATE", "customers", entity.Id, $"Müşteri eklendi: {entity.Name} ({entity.Company})");
        return StatusCode(201, entity);
    }

    [HttpPut("customers/{id:long}")]
    public async Task<IActionResult> UpdateCustomer(long id, [FromBody] Customer input)
    {
        var existing = await _db.Customers.FindAsync(id);
        if (existing is null) return NotFound(new { error = "Müşteri bulunamadı." });

        if (!string.IsNullOrWhiteSpace(input.Name)) existing.Name = input.Name.Trim();
        if (!string.IsNullOrWhiteSpace(input.Company)) existing.Company = input.Company.Trim();
        if (input.Email is not null) existing.Email = input.Email.Trim();
        if (input.Phone is not null) existing.Phone = input.Phone.Trim();
        if (!string.IsNullOrWhiteSpace(input.Status)) existing.Status = input.Status;

        // Keep linked project labels synced
        var linkedProjects = await _db.Projects.Where(p => p.CustomerId == id).ToListAsync();
        var nextLabel = $"{existing.Name} - {existing.Company}";
        foreach (var p in linkedProjects)
        {
            p.Customer = nextLabel;
        }

        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "UPDATE", "customers", id, $"Müşteri güncellendi: {existing.Name}");
        return Ok(existing);
    }

    [HttpDelete("customers/{id:long}")]
    public async Task<IActionResult> DeleteCustomer(long id)
    {
        if (!AuditService.IsAdmin(User))
        {
            return StatusCode(403, new { error = "Silme işlemi için yönetici yetkisi gerekir." });
        }

        var existing = await _db.Customers.FindAsync(id);
        if (existing is null) return NotFound(new { error = "Müşteri bulunamadı." });

        _db.Customers.Remove(existing);
        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "DELETE", "customers", id, $"Müşteri silindi: {existing.Name}");
        return Ok(new { deleted = existing });
    }

    // --- Customer Notes ---
    [HttpGet("customer-notes")]
    public async Task<IActionResult> GetNotes() =>
        Ok(await _db.CustomerNotes.OrderByDescending(n => n.CreatedAt).ToListAsync());

    [HttpPost("customer-notes")]
    public async Task<IActionResult> CreateNote([FromBody] CustomerNote input)
    {
        if (input.CustomerId <= 0 || string.IsNullOrWhiteSpace(input.Content))
        {
            return BadRequest(new { error = "Müşteri ID ve not içeriği zorunludur." });
        }

        var (_, actorName, _) = AuditService.GetActor(User);
        var note = new CustomerNote
        {
            Id = input.Id > 0 ? input.Id : DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
            CustomerId = input.CustomerId,
            Author = string.IsNullOrWhiteSpace(input.Author) ? actorName : input.Author.Trim(),
            Content = input.Content.Trim(),
            CreatedAt = DateTime.UtcNow.ToString("O")
        };

        _db.CustomerNotes.Add(note);
        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "CREATE", "customer_notes", note.Id, $"Müşteri #{note.CustomerId} için not eklendi.");
        return StatusCode(201, note);
    }

    [HttpDelete("customer-notes/{id:long}")]
    public async Task<IActionResult> DeleteNote(long id)
    {
        var existing = await _db.CustomerNotes.FindAsync(id);
        if (existing is null) return NotFound(new { error = "Not bulunamadı." });

        _db.CustomerNotes.Remove(existing);
        await _db.SaveChangesAsync();
        return Ok(new { deleted = existing });
    }
}
