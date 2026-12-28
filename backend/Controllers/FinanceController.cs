using BizManager.Api.Data;
using BizManager.Api.Models;
using BizManager.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BizManager.Api.Controllers;

[ApiController]
[Route("api")]
public class FinanceController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly AuditService _audit;

    public FinanceController(AppDbContext db, AuditService audit)
    {
        _db = db;
        _audit = audit;
    }

    // --- Transactions ---
    [HttpGet("transactions")]
    public async Task<IActionResult> GetTransactions([FromQuery] string? type, [FromQuery] string? category)
    {
        var query = _db.Transactions.AsQueryable();
        if (!string.IsNullOrWhiteSpace(type) && type != "all")
        {
            query = query.Where(t => t.Type == type);
        }
        if (!string.IsNullOrWhiteSpace(category))
        {
            query = query.Where(t => t.Category == category);
        }
        return Ok(await query.OrderByDescending(t => t.Date).ThenByDescending(t => t.Id).ToListAsync());
    }

    [HttpPost("transactions")]
    public async Task<IActionResult> CreateTransaction([FromBody] TransactionRecord input)
    {
        if (string.IsNullOrWhiteSpace(input.Title) || input.Amount <= 0)
        {
            return BadRequest(new { error = "Başlık ve 0'dan büyük tutar zorunludur." });
        }

        var entity = new TransactionRecord
        {
            Id = input.Id > 0 ? input.Id : DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() + Random.Shared.Next(1, 99),
            Title = input.Title.Trim(),
            Type = input.Type == "expense" ? "expense" : "income",
            Category = string.IsNullOrWhiteSpace(input.Category) ? "Genel" : input.Category.Trim(),
            Amount = input.Amount,
            Date = string.IsNullOrWhiteSpace(input.Date) ? DateTime.UtcNow.ToString("yyyy-MM-dd") : input.Date,
            ProjectId = input.ProjectId
        };

        _db.Transactions.Add(entity);
        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "CREATE", "transactions", entity.Id, $"{(entity.Type == "income" ? "Gelir" : "Gider")}: {entity.Title}");
        return StatusCode(201, entity);
    }

    [HttpPut("transactions/{id:long}")]
    public async Task<IActionResult> UpdateTransaction(long id, [FromBody] TransactionRecord input)
    {
        var existing = await _db.Transactions.FindAsync(id);
        if (existing is null) return NotFound(new { error = "Finansal kayıt bulunamadı." });

        if (!string.IsNullOrWhiteSpace(input.Title)) existing.Title = input.Title.Trim();
        existing.Type = input.Type == "expense" ? "expense" : "income";
        if (!string.IsNullOrWhiteSpace(input.Category)) existing.Category = input.Category.Trim();
        if (input.Amount > 0) existing.Amount = input.Amount;
        if (!string.IsNullOrWhiteSpace(input.Date)) existing.Date = input.Date;
        existing.ProjectId = input.ProjectId;

        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "UPDATE", "transactions", id, $"Finansal kayıt güncellendi: {existing.Title}");
        return Ok(existing);
    }

    [HttpDelete("transactions/{id:long}")]
    public async Task<IActionResult> DeleteTransaction(long id)
    {
        if (!AuditService.IsAdmin(User))
        {
            return StatusCode(403, new { error = "Silme işlemi için yönetici yetkisi gerekir." });
        }

        var existing = await _db.Transactions.FindAsync(id);
        if (existing is null) return NotFound(new { error = "Finansal kayıt bulunamadı." });

        _db.Transactions.Remove(existing);
        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "DELETE", "transactions", id, $"Finansal kayıt silindi: {existing.Title}");
        return Ok(new { deleted = existing });
    }

    // --- Recurring Expenses ---
    [HttpGet("recurring-expenses")]
    public async Task<IActionResult> GetRecurring() =>
        Ok(await _db.RecurringExpenses.OrderBy(r => r.DayOfMonth).ToListAsync());

    [HttpPost("recurring-expenses")]
    public async Task<IActionResult> CreateRecurring([FromBody] RecurringExpense input)
    {
        if (string.IsNullOrWhiteSpace(input.Title) || input.Amount <= 0)
        {
            return BadRequest(new { error = "Başlık ve 0'dan büyük tutar zorunludur." });
        }

        var entity = new RecurringExpense
        {
            Id = input.Id > 0 ? input.Id : DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
            Title = input.Title.Trim(),
            Category = string.IsNullOrWhiteSpace(input.Category) ? "Ofis" : input.Category.Trim(),
            Amount = input.Amount,
            DayOfMonth = Math.Clamp(input.DayOfMonth, 1, 28),
            Active = input.Active,
            LastAppliedMonth = input.LastAppliedMonth ?? string.Empty
        };

        _db.RecurringExpenses.Add(entity);
        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "CREATE", "recurring_expenses", entity.Id, $"Sabit gider eklendi: {entity.Title}");
        return StatusCode(201, entity);
    }

    [HttpPut("recurring-expenses/{id:long}")]
    public async Task<IActionResult> UpdateRecurring(long id, [FromBody] RecurringExpense input)
    {
        var existing = await _db.RecurringExpenses.FindAsync(id);
        if (existing is null) return NotFound(new { error = "Tekrarlayan gider bulunamadı." });

        if (!string.IsNullOrWhiteSpace(input.Title)) existing.Title = input.Title.Trim();
        if (!string.IsNullOrWhiteSpace(input.Category)) existing.Category = input.Category.Trim();
        if (input.Amount > 0) existing.Amount = input.Amount;
        if (input.DayOfMonth is >= 1 and <= 28) existing.DayOfMonth = input.DayOfMonth;
        existing.Active = input.Active;
        if (input.LastAppliedMonth is not null) existing.LastAppliedMonth = input.LastAppliedMonth;

        await _db.SaveChangesAsync();
        return Ok(existing);
    }

    [HttpDelete("recurring-expenses/{id:long}")]
    public async Task<IActionResult> DeleteRecurring(long id)
    {
        if (!AuditService.IsAdmin(User))
        {
            return StatusCode(403, new { error = "Silme işlemi için yönetici yetkisi gerekir." });
        }

        var existing = await _db.RecurringExpenses.FindAsync(id);
        if (existing is null) return NotFound(new { error = "Tekrarlayan gider bulunamadı." });

        _db.RecurringExpenses.Remove(existing);
        await _db.SaveChangesAsync();
        return Ok(new { deleted = existing });
    }

    // --- Invoices & Quotes ---
    [HttpGet("invoices")]
    public async Task<IActionResult> GetInvoices() =>
        Ok(await _db.Invoices.OrderByDescending(i => i.IssueDate).ThenByDescending(i => i.Id).ToListAsync());

    [HttpPost("invoices")]
    public async Task<IActionResult> CreateInvoice([FromBody] Invoice input)
    {
        if (string.IsNullOrWhiteSpace(input.CustomerName))
        {
            return BadRequest(new { error = "Müşteri bilgisi zorunludur." });
        }

        var items = input.Items ?? new List<InvoiceLineItem>();
        var subtotal = items.Sum(i => Math.Max(1, i.Qty) * i.UnitPrice);
        var taxRate = input.TaxRate;
        var taxAmount = Math.Round(subtotal * taxRate / 100m, 2);
        var total = subtotal + taxAmount;
        var docType = input.Type == "quote" ? "quote" : "invoice";
        var id = input.Id > 0 ? input.Id : DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();

        var entity = new Invoice
        {
            Id = id,
            InvoiceNumber = string.IsNullOrWhiteSpace(input.InvoiceNumber)
                ? $"{(docType == "quote" ? "TKL" : "INV")}-{DateTime.UtcNow.Year}-{id.ToString()[^4..]}"
                : input.InvoiceNumber.Trim(),
            Type = docType,
            CustomerId = input.CustomerId,
            CustomerName = input.CustomerName.Trim(),
            ProjectId = input.ProjectId,
            ProjectName = (input.ProjectName ?? "").Trim(),
            IssueDate = string.IsNullOrWhiteSpace(input.IssueDate) ? DateTime.UtcNow.ToString("yyyy-MM-dd") : input.IssueDate,
            DueDate = input.DueDate ?? string.Empty,
            TaxRate = taxRate,
            Status = string.IsNullOrWhiteSpace(input.Status) ? "Taslak" : input.Status,
            Items = items,
            Subtotal = subtotal,
            TaxAmount = taxAmount,
            Total = total,
            Notes = (input.Notes ?? "").Trim()
        };

        _db.Invoices.Add(entity);
        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "CREATE", "invoices", entity.Id, $"Belge oluşturuldu: {entity.InvoiceNumber}");
        return StatusCode(201, entity);
    }

    [HttpPut("invoices/{id:long}")]
    public async Task<IActionResult> UpdateInvoice(long id, [FromBody] Invoice input)
    {
        var existing = await _db.Invoices.FindAsync(id);
        if (existing is null) return NotFound(new { error = "Fatura/Teklif bulunamadı." });

        if (!string.IsNullOrWhiteSpace(input.InvoiceNumber)) existing.InvoiceNumber = input.InvoiceNumber.Trim();
        if (!string.IsNullOrWhiteSpace(input.Type)) existing.Type = input.Type == "quote" ? "quote" : "invoice";
        if (!string.IsNullOrWhiteSpace(input.CustomerName)) existing.CustomerName = input.CustomerName.Trim();
        if (input.ProjectName is not null) existing.ProjectName = input.ProjectName.Trim();
        if (!string.IsNullOrWhiteSpace(input.IssueDate)) existing.IssueDate = input.IssueDate;
        if (input.DueDate is not null) existing.DueDate = input.DueDate;
        if (!string.IsNullOrWhiteSpace(input.Status)) existing.Status = input.Status;
        if (input.Notes is not null) existing.Notes = input.Notes.Trim();

        if (input.Items is { Count: > 0 })
        {
            existing.Items = input.Items;
            existing.TaxRate = input.TaxRate;
            existing.Subtotal = input.Items.Sum(i => Math.Max(1, i.Qty) * i.UnitPrice);
            existing.TaxAmount = Math.Round(existing.Subtotal * existing.TaxRate / 100m, 2);
            existing.Total = existing.Subtotal + existing.TaxAmount;
        }

        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "UPDATE", "invoices", id, $"{existing.InvoiceNumber} güncellendi ({existing.Status})");
        return Ok(existing);
    }

    [HttpDelete("invoices/{id:long}")]
    public async Task<IActionResult> DeleteInvoice(long id)
    {
        if (!AuditService.IsAdmin(User))
        {
            return StatusCode(403, new { error = "Silme işlemi için yönetici yetkisi gerekir." });
        }

        var existing = await _db.Invoices.FindAsync(id);
        if (existing is null) return NotFound(new { error = "Fatura/Teklif bulunamadı." });

        _db.Invoices.Remove(existing);
        await _db.SaveChangesAsync();
        await _audit.LogAsync(User, "DELETE", "invoices", id, $"{existing.InvoiceNumber} silindi.");
        return Ok(new { deleted = existing });
    }
}
