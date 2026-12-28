using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace BizManager.Api.Models;

public class AppUser
{
    public long Id { get; set; }

    [Required, MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [Required, MaxLength(180)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [JsonIgnore]
    public string PasswordHash { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string Role { get; set; } = "member";

    [Required, MaxLength(20)]
    public string ApprovalStatus { get; set; } = "Approved";

    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("O");
}

public class AppSetting
{
    [Key, MaxLength(64)]
    public string Key { get; set; } = "app";

    public string ValueJson { get; set; } = "{}";
}

public class Customer
{
    public long Id { get; set; }

    [MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(180)]
    public string Company { get; set; } = string.Empty;

    [MaxLength(180)]
    public string Email { get; set; } = string.Empty;

    [MaxLength(50)]
    public string Phone { get; set; } = string.Empty;

    [MaxLength(40)]
    public string Status { get; set; } = "Aktif";

    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("O");

    [JsonIgnore]
    public ICollection<CustomerNote> Notes { get; set; } = new List<CustomerNote>();
}

public class CustomerNote
{
    public long Id { get; set; }

    public long CustomerId { get; set; }

    [MaxLength(120)]
    public string Author { get; set; } = "Yönetici";

    [Required]
    public string Content { get; set; } = string.Empty;

    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("O");

    [JsonIgnore]
    public Customer? Customer { get; set; }
}

public class Project
{
    public long Id { get; set; }

    [MaxLength(180)]
    public string Name { get; set; } = string.Empty;

    public long? CustomerId { get; set; }

    [MaxLength(220)]
    public string Customer { get; set; } = string.Empty;

    public decimal Budget { get; set; }

    [MaxLength(40)]
    public string Status { get; set; } = "Planlama";

    [MaxLength(20)]
    public string Deadline { get; set; } = string.Empty;
}

public class TaskItem
{
    public long Id { get; set; }

    [MaxLength(250)]
    public string Title { get; set; } = string.Empty;

    public bool Completed { get; set; }

    [MaxLength(30)]
    public string Status { get; set; } = "todo";

    [MaxLength(30)]
    public string Priority { get; set; } = "Orta";

    public long? ProjectId { get; set; }

    [MaxLength(20)]
    public string DueDate { get; set; } = string.Empty;
}

public class TransactionRecord
{
    public long Id { get; set; }

    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(20)]
    public string Type { get; set; } = "income";

    [MaxLength(80)]
    public string Category { get; set; } = "Genel";

    public decimal Amount { get; set; }

    [MaxLength(20)]
    public string Date { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd");

    public long? ProjectId { get; set; }
}

public class RecurringExpense
{
    public long Id { get; set; }

    [MaxLength(180)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(80)]
    public string Category { get; set; } = "Ofis";

    public decimal Amount { get; set; }

    public int DayOfMonth { get; set; } = 1;

    public bool Active { get; set; } = true;

    [MaxLength(10)]
    public string LastAppliedMonth { get; set; } = string.Empty;
}

public class InvoiceLineItem
{
    public string Description { get; set; } = string.Empty;
    public int Qty { get; set; } = 1;
    public decimal UnitPrice { get; set; }
}

public class Invoice
{
    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    public long Id { get; set; }

    [MaxLength(60)]
    public string InvoiceNumber { get; set; } = string.Empty;

    [MaxLength(20)]
    public string Type { get; set; } = "invoice";

    public long? CustomerId { get; set; }

    [MaxLength(220)]
    public string CustomerName { get; set; } = string.Empty;

    public long? ProjectId { get; set; }

    [MaxLength(180)]
    public string ProjectName { get; set; } = string.Empty;

    [MaxLength(20)]
    public string IssueDate { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd");

    [MaxLength(20)]
    public string DueDate { get; set; } = string.Empty;

    public decimal TaxRate { get; set; } = 20;

    [MaxLength(30)]
    public string Status { get; set; } = "Taslak";

    [JsonIgnore]
    public string ItemsJson { get; set; } = "[]";

    [NotMapped]
    public List<InvoiceLineItem> Items
    {
        get
        {
            try
            {
                return JsonSerializer.Deserialize<List<InvoiceLineItem>>(ItemsJson, JsonOpts) ?? new();
            }
            catch
            {
                return new();
            }
        }
        set => ItemsJson = JsonSerializer.Serialize(value ?? new(), JsonOpts);
    }

    public decimal Subtotal { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal Total { get; set; }
    public string Notes { get; set; } = string.Empty;
}

public class Creator
{
    public long Id { get; set; }

    [MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(100)]
    public string Handle { get; set; } = string.Empty;

    [MaxLength(40)]
    public string Platform { get; set; } = "Instagram";

    [MaxLength(80)]
    public string Category { get; set; } = "Genel";

    public long Followers { get; set; }
    public double EngagementRate { get; set; }
    public decimal RatePerPost { get; set; }

    [MaxLength(180)]
    public string Email { get; set; } = string.Empty;

    [MaxLength(30)]
    public string Status { get; set; } = "Aktif";
}

public class Campaign
{
    public long Id { get; set; }

    [MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    public long? BrandCustomerId { get; set; }

    [MaxLength(180)]
    public string BrandName { get; set; } = string.Empty;

    public long? CreatorId { get; set; }

    [MaxLength(180)]
    public string CreatorName { get; set; } = string.Empty;

    public decimal Budget { get; set; }
    public decimal CommissionRate { get; set; } = 20;

    [MaxLength(30)]
    public string Status { get; set; } = "Planlama";

    [MaxLength(200)]
    public string Deliverable { get; set; } = string.Empty;

    [MaxLength(20)]
    public string DeliverableDate { get; set; } = string.Empty;

    public long Views { get; set; }
    public long Clicks { get; set; }
    public long Conversions { get; set; }
    public string Notes { get; set; } = string.Empty;
}

public class AuditLog
{
    public long Id { get; set; }

    [MaxLength(120)]
    public string UserName { get; set; } = "Sistem";

    [MaxLength(30)]
    public string UserRole { get; set; } = "admin";

    [MaxLength(30)]
    public string Action { get; set; } = string.Empty;

    [MaxLength(60)]
    public string Entity { get; set; } = string.Empty;

    [MaxLength(60)]
    public string EntityId { get; set; } = string.Empty;

    public string Summary { get; set; } = string.Empty;

    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("O");
}
