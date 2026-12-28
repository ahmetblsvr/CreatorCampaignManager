using System.Text.Json;
using BizManager.Api.Data;
using BizManager.Api.Models;
using BizManager.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BizManager.Api.Controllers;

[ApiController]
[Route("api")]
public class SystemController : ControllerBase
{
    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    private readonly AppDbContext _db;
    private readonly AuditService _audit;

    public SystemController(AppDbContext db, AuditService audit)
    {
        _db = db;
        _audit = audit;
    }

    private async Task<AppSettingsDto> LoadSettingsAsync()
    {
        var row = await _db.Settings.FindAsync("app");
        if (row is null) return new AppSettingsDto();
        return JsonSerializer.Deserialize<AppSettingsDto>(row.ValueJson, JsonOpts) ?? new AppSettingsDto();
    }

    [HttpGet("health")]
    public IActionResult Health() => Ok(new
    {
        status = "ok",
        framework = "ASP.NET Core 8 Web API",
        orm = "Entity Framework Core",
        database = "SQLite",
        timestamp = DateTime.UtcNow.ToString("O")
    });

    [HttpGet("summary")]
    public async Task<IActionResult> Summary()
    {
        var customers = await _db.Customers.CountAsync();
        var projects = await _db.Projects.ToListAsync();
        var tasks = await _db.Tasks.ToListAsync();
        var transactions = await _db.Transactions.ToListAsync();
        var invoices = await _db.Invoices.CountAsync();
        var creators = await _db.Creators.CountAsync();
        var campaigns = await _db.Campaigns.ToListAsync();

        var totalIncome = transactions.Where(t => t.Type == "income").Sum(t => t.Amount);
        var totalExpense = transactions.Where(t => t.Type == "expense").Sum(t => t.Amount);

        return Ok(new
        {
            totalCustomers = customers,
            totalProjects = projects.Count,
            activeProjects = projects.Count(p => p.Status == "Devam Ediyor"),
            totalBudget = projects.Sum(p => p.Budget),
            totalTasks = tasks.Count,
            completedTasks = tasks.Count(t => t.Completed),
            totalIncome,
            totalExpense,
            netBalance = totalIncome - totalExpense,
            totalInvoices = invoices,
            totalCreators = creators,
            activeCampaigns = campaigns.Count(c => c.Status == "Yayında")
        });
    }

    [HttpGet("bootstrap")]
    public async Task<IActionResult> GetBootstrap()
    {
        return Ok(new
        {
            settings = await LoadSettingsAsync(),
            customers = await _db.Customers.OrderByDescending(c => c.Id).ToListAsync(),
            customerNotes = await _db.CustomerNotes.OrderByDescending(n => n.CreatedAt).ToListAsync(),
            projects = await _db.Projects.OrderByDescending(p => p.Id).ToListAsync(),
            tasks = await _db.Tasks.OrderByDescending(t => t.Id).ToListAsync(),
            transactions = await _db.Transactions.OrderByDescending(t => t.Date).ThenByDescending(t => t.Id).ToListAsync(),
            recurringExpenses = await _db.RecurringExpenses.OrderBy(r => r.DayOfMonth).ToListAsync(),
            invoices = await _db.Invoices.OrderByDescending(i => i.IssueDate).ThenByDescending(i => i.Id).ToListAsync(),
            creators = await _db.Creators.OrderByDescending(c => c.Id).ToListAsync(),
            campaigns = await _db.Campaigns.OrderByDescending(c => c.Id).ToListAsync(),
            auditLogs = await _db.AuditLogs.OrderByDescending(a => a.CreatedAt).Take(100).ToListAsync(),
            users = await _db.Users.OrderBy(u => u.Id).Select(u => new UserPublicDto
            {
                Id = u.Id,
                Name = u.Name,
                Email = u.Email,
                Role = u.Role,
                ApprovalStatus = string.IsNullOrWhiteSpace(u.ApprovalStatus) ? "Approved" : u.ApprovalStatus,
                CreatedAt = u.CreatedAt
            }).ToListAsync()
        });
    }

    [HttpPost("bootstrap")]
    public async Task<IActionResult> ReplaceBootstrap([FromBody] BootstrapPayload payload)
    {
        if (!AuditService.IsAdmin(User))
        {
            return StatusCode(403, new { error = "Yedek geri yükleme için yönetici yetkisi gerekir." });
        }

        await using var tx = await _db.Database.BeginTransactionAsync();
        try
        {
            if (payload.Settings is not null)
            {
                await SaveSettingsInternalAsync(payload.Settings);
            }
            if (payload.Customers is not null)
            {
                _db.CustomerNotes.RemoveRange(_db.CustomerNotes);
                _db.Customers.RemoveRange(_db.Customers);
                await _db.SaveChangesAsync();
                _db.Customers.AddRange(payload.Customers);
            }
            if (payload.CustomerNotes is not null)
            {
                _db.CustomerNotes.AddRange(payload.CustomerNotes);
            }
            if (payload.Projects is not null)
            {
                _db.Projects.RemoveRange(_db.Projects);
                _db.Projects.AddRange(payload.Projects);
            }
            if (payload.Tasks is not null)
            {
                _db.Tasks.RemoveRange(_db.Tasks);
                _db.Tasks.AddRange(payload.Tasks);
            }
            if (payload.Transactions is not null)
            {
                _db.Transactions.RemoveRange(_db.Transactions);
                _db.Transactions.AddRange(payload.Transactions);
            }
            if (payload.RecurringExpenses is not null)
            {
                _db.RecurringExpenses.RemoveRange(_db.RecurringExpenses);
                _db.RecurringExpenses.AddRange(payload.RecurringExpenses);
            }
            if (payload.Invoices is not null)
            {
                _db.Invoices.RemoveRange(_db.Invoices);
                _db.Invoices.AddRange(payload.Invoices);
            }
            if (payload.Creators is not null)
            {
                _db.Creators.RemoveRange(_db.Creators);
                _db.Creators.AddRange(payload.Creators);
            }
            if (payload.Campaigns is not null)
            {
                _db.Campaigns.RemoveRange(_db.Campaigns);
                _db.Campaigns.AddRange(payload.Campaigns);
            }

            await _db.SaveChangesAsync();
            await tx.CommitAsync();
        }
        catch
        {
            await tx.RollbackAsync();
            throw;
        }

        await _audit.LogAsync(User, "IMPORT", "bootstrap", "", "JSON yedek dosyası SQLite veritabanına geri yüklendi.");
        return await GetBootstrap();
    }

    [HttpGet("settings")]
    public async Task<IActionResult> GetSettings() => Ok(await LoadSettingsAsync());

    [HttpPut("settings")]
    public async Task<IActionResult> UpdateSettings([FromBody] AppSettingsDto incoming)
    {
        if (!AuditService.IsAdmin(User))
        {
            return StatusCode(403, new { error = "Şirket ayarlarını yalnızca yöneticiler değiştirebilir." });
        }
        var saved = await SaveSettingsInternalAsync(incoming);
        await _audit.LogAsync(User, "UPDATE", "settings", "app", "Uygulama ayarları güncellendi.");
        return Ok(saved);
    }

    private async Task<AppSettingsDto> SaveSettingsInternalAsync(AppSettingsDto incoming)
    {
        var current = await LoadSettingsAsync();
        var merged = new AppSettingsDto
        {
            CompanyName = string.IsNullOrWhiteSpace(incoming.CompanyName) ? current.CompanyName : incoming.CompanyName.Trim(),
            CompanyAddress = incoming.CompanyAddress ?? current.CompanyAddress,
            TaxNumber = incoming.TaxNumber ?? current.TaxNumber,
            Currency = string.IsNullOrWhiteSpace(incoming.Currency) ? current.Currency : incoming.Currency,
            Theme = string.IsNullOrWhiteSpace(incoming.Theme) ? current.Theme : incoming.Theme
        };

        var row = await _db.Settings.FindAsync("app");
        var json = JsonSerializer.Serialize(merged, JsonOpts);
        if (row is null)
        {
            _db.Settings.Add(new AppSetting { Key = "app", ValueJson = json });
        }
        else
        {
            row.ValueJson = json;
        }
        await _db.SaveChangesAsync();
        return merged;
    }

    [HttpGet("audit-logs")]
    public async Task<IActionResult> GetAuditLogs()
    {
        var logs = await _db.AuditLogs
            .OrderByDescending(a => a.CreatedAt)
            .Take(100)
            .ToListAsync();
        return Ok(logs);
    }
}
