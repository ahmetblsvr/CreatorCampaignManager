using BizManager.Api.Data;
using BizManager.Api.Models;
using BizManager.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BizManager.Api.Controllers;

[ApiController]
[Route("api")]
public class CampaignsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly AuditService _audit;

    public CampaignsController(AppDbContext db, AuditService audit)
    {
        _db = db;
        _audit = audit;
    }

    // --- Creators ---
    [HttpGet("creators")]
    public async Task<IActionResult> GetCreators() =>
        Ok(await _db.Creators.OrderByDescending(c => c.Id).ToListAsync());

    [HttpPost("creators")]
    public async Task<IActionResult> CreateCreator([FromBody] Creator input)
    {
        if (string.IsNullOrWhiteSpace(input.Name) || string.IsNullOrWhiteSpace(input.Handle))
        {
            return BadRequest(new { error = "Creator adı ve @kullanıcı adı zorunludur." });
        }

        var handle = input.Handle.Trim();
        if (!handle.StartsWith('@')) handle = $"@{handle}";

        var entity = new Creator
        {
            Id = input.Id > 0 ? input.Id : DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
            Name = input.Name.Trim(),
            Handle = handle,
            Platform = string.IsNullOrWhiteSpace(input.Platform) ? "Instagram" : input.Platform,
            Category = string.IsNullOrWhiteSpace(input.Category) ? "Genel" : input.Category.Trim(),
            Followers = input.Followers,
            EngagementRate = input.EngagementRate,
            RatePerPost = input.RatePerPost,
            Email = (input.Email ?? "").Trim(),
            Status = string.IsNullOrWhiteSpace(input.Status) ? "Aktif" : input.Status
        };

        _db.Creators.Add(entity);
        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "CREATE", "creators", entity.Id, $"Creator eklendi: {entity.Name} ({entity.Handle})");
        return StatusCode(201, entity);
    }

    [HttpPut("creators/{id:long}")]
    public async Task<IActionResult> UpdateCreator(long id, [FromBody] Creator input)
    {
        var existing = await _db.Creators.FindAsync(id);
        if (existing is null) return NotFound(new { error = "Creator bulunamadı." });

        if (!string.IsNullOrWhiteSpace(input.Name)) existing.Name = input.Name.Trim();
        if (!string.IsNullOrWhiteSpace(input.Handle))
        {
            var handle = input.Handle.Trim();
            existing.Handle = handle.StartsWith('@') ? handle : $"@{handle}";
        }
        if (!string.IsNullOrWhiteSpace(input.Platform)) existing.Platform = input.Platform;
        if (!string.IsNullOrWhiteSpace(input.Category)) existing.Category = input.Category.Trim();
        existing.Followers = input.Followers;
        existing.EngagementRate = input.EngagementRate;
        existing.RatePerPost = input.RatePerPost;
        if (input.Email is not null) existing.Email = input.Email.Trim();
        if (!string.IsNullOrWhiteSpace(input.Status)) existing.Status = input.Status;

        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "UPDATE", "creators", id, $"Creator güncellendi: {existing.Name}");
        return Ok(existing);
    }

    [HttpDelete("creators/{id:long}")]
    public async Task<IActionResult> DeleteCreator(long id)
    {
        if (!AuditService.IsAdmin(User))
        {
            return StatusCode(403, new { error = "Silme işlemi için yönetici yetkisi gerekir." });
        }

        var existing = await _db.Creators.FindAsync(id);
        if (existing is null) return NotFound(new { error = "Creator bulunamadı." });

        _db.Creators.Remove(existing);
        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "DELETE", "creators", id, $"Creator silindi: {existing.Name}");
        return Ok(new { deleted = existing });
    }

    // --- Campaigns ---
    [HttpGet("campaigns")]
    public async Task<IActionResult> GetCampaigns() =>
        Ok(await _db.Campaigns.OrderByDescending(c => c.Id).ToListAsync());

    [HttpPost("campaigns")]
    public async Task<IActionResult> CreateCampaign([FromBody] Campaign input)
    {
        if (string.IsNullOrWhiteSpace(input.Name) || string.IsNullOrWhiteSpace(input.BrandName) || string.IsNullOrWhiteSpace(input.CreatorName))
        {
            return BadRequest(new { error = "Kampanya adı, marka ve creator zorunludur." });
        }

        var entity = new Campaign
        {
            Id = input.Id > 0 ? input.Id : DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
            Name = input.Name.Trim(),
            BrandCustomerId = input.BrandCustomerId,
            BrandName = input.BrandName.Trim(),
            CreatorId = input.CreatorId,
            CreatorName = input.CreatorName.Trim(),
            Budget = input.Budget,
            CommissionRate = input.CommissionRate,
            Status = string.IsNullOrWhiteSpace(input.Status) ? "Planlama" : input.Status,
            Deliverable = (input.Deliverable ?? "").Trim(),
            DeliverableDate = input.DeliverableDate ?? string.Empty,
            Views = input.Views,
            Clicks = input.Clicks,
            Conversions = input.Conversions,
            Notes = (input.Notes ?? "").Trim()
        };

        _db.Campaigns.Add(entity);
        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "CREATE", "campaigns", entity.Id, $"Kampanya oluşturuldu: {entity.Name}");
        return StatusCode(201, entity);
    }

    [HttpPut("campaigns/{id:long}")]
    public async Task<IActionResult> UpdateCampaign(long id, [FromBody] Campaign input)
    {
        var existing = await _db.Campaigns.FindAsync(id);
        if (existing is null) return NotFound(new { error = "Kampanya bulunamadı." });

        if (!string.IsNullOrWhiteSpace(input.Name)) existing.Name = input.Name.Trim();
        existing.BrandCustomerId = input.BrandCustomerId;
        if (!string.IsNullOrWhiteSpace(input.BrandName)) existing.BrandName = input.BrandName.Trim();
        existing.CreatorId = input.CreatorId;
        if (!string.IsNullOrWhiteSpace(input.CreatorName)) existing.CreatorName = input.CreatorName.Trim();
        existing.Budget = input.Budget;
        existing.CommissionRate = input.CommissionRate;
        if (!string.IsNullOrWhiteSpace(input.Status)) existing.Status = input.Status;
        if (input.Deliverable is not null) existing.Deliverable = input.Deliverable.Trim();
        if (input.DeliverableDate is not null) existing.DeliverableDate = input.DeliverableDate;
        existing.Views = input.Views;
        existing.Clicks = input.Clicks;
        existing.Conversions = input.Conversions;
        if (input.Notes is not null) existing.Notes = input.Notes.Trim();

        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "UPDATE", "campaigns", id, $"Kampanya güncellendi: {existing.Name} ({existing.Status})");
        return Ok(existing);
    }

    [HttpDelete("campaigns/{id:long}")]
    public async Task<IActionResult> DeleteCampaign(long id)
    {
        if (!AuditService.IsAdmin(User))
        {
            return StatusCode(403, new { error = "Silme işlemi için yönetici yetkisi gerekir." });
        }

        var existing = await _db.Campaigns.FindAsync(id);
        if (existing is null) return NotFound(new { error = "Kampanya bulunamadı." });

        _db.Campaigns.Remove(existing);
        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "DELETE", "campaigns", id, $"Kampanya silindi: {existing.Name}");
        return Ok(new { deleted = existing });
    }
}
