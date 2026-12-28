using System.Text.Json;
using BizManager.Api.Models;
using BizManager.Api.Services;

namespace BizManager.Api.Data;

public static class DbInitializer
{
    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    private static string RelDate(int dayOffset) =>
        DateTime.UtcNow.AddDays(dayOffset).ToString("yyyy-MM-dd");

    private static string MonthDate(int monthOffset, int day)
    {
        var dt = DateTime.UtcNow.AddMonths(monthOffset);
        var safeDay = Math.Min(day, 28);
        return new DateTime(dt.Year, dt.Month, safeDay).ToString("yyyy-MM-dd");
    }

    public static void Seed(AppDbContext db, AuthService authService)
    {
        var now = DateTime.UtcNow.ToString("O");

        if (!db.Users.Any())
        {
            db.Users.AddRange(
                new AppUser
                {
                    Id = 1,
                    Name = "Ahmet Yönetici",
                    Email = "admin@bizmanager.com",
                    PasswordHash = authService.HashPassword("admin123"),
                    Role = "admin",
                    CreatedAt = now
                },
                new AppUser
                {
                    Id = 2,
                    Name = "Zeynep Ekip",
                    Email = "ekip@bizmanager.com",
                    PasswordHash = authService.HashPassword("ekip123"),
                    Role = "member",
                    CreatedAt = now
                }
            );
            db.SaveChanges();
        }

        if (!db.Settings.Any())
        {
            db.Settings.Add(new AppSetting
            {
                Key = "app",
                ValueJson = JsonSerializer.Serialize(new AppSettingsDto(), JsonOpts)
            });
            db.SaveChanges();
        }

        if (!db.Customers.Any())
        {
            db.Customers.AddRange(
                new Customer { Id = 1, Name = "Ahmet Yılmaz", Company = "ABC Teknoloji", Email = "ahmet@abcteknoloji.com", Phone = "0532 111 22 33", Status = "Aktif", CreatedAt = now },
                new Customer { Id = 2, Name = "Mehmet Demir", Company = "XYZ Yazılım", Email = "mehmet@xyzyazilim.com", Phone = "0533 222 33 44", Status = "Aktif", CreatedAt = now },
                new Customer { Id = 3, Name = "Ayşe Kaya", Company = "Kaya Danışmanlık", Email = "ayse@kayadanismanlik.com", Phone = "0535 333 44 55", Status = "Aktif", CreatedAt = now },
                new Customer { Id = 4, Name = "Selin Arslan", Company = "Nova Kozmetik", Email = "selin@novakozmetik.com", Phone = "0536 444 55 66", Status = "Potansiyel", CreatedAt = now }
            );
            db.SaveChanges();

            db.CustomerNotes.AddRange(
                new CustomerNote { Id = 1, CustomerId = 1, Author = "Ahmet Yönetici", Content = "Web sitesi yenileme kapsamı onaylandı, ikinci faz planlanıyor.", CreatedAt = now },
                new CustomerNote { Id = 2, CustomerId = 2, Author = "Zeynep Ekip", Content = "Mobil uygulama tasarım sunumu paylaşıldı, geri bildirim bekleniyor.", CreatedAt = now }
            );

            db.Projects.AddRange(
                new Project { Id = 1, Name = "Web Sitesi Geliştirme", CustomerId = 1, Customer = "Ahmet Yılmaz - ABC Teknoloji", Budget = 45000, Status = "Devam Ediyor", Deadline = RelDate(12) },
                new Project { Id = 2, Name = "Mobil Uygulama", CustomerId = 2, Customer = "Mehmet Demir - XYZ Yazılım", Budget = 75000, Status = "Planlama", Deadline = RelDate(28) },
                new Project { Id = 3, Name = "Veri Analizi", CustomerId = 3, Customer = "Ayşe Kaya - Kaya Danışmanlık", Budget = 28000, Status = "Tamamlandı", Deadline = RelDate(-5) }
            );

            db.Tasks.AddRange(
                new TaskItem { Id = 1, Title = "Müşteriyle kapsam toplantısı yap", Completed = false, Status = "in_progress", Priority = "Yüksek", ProjectId = 1, DueDate = RelDate(2) },
                new TaskItem { Id = 2, Title = "Aylık performans raporunu hazırla", Completed = true, Status = "done", Priority = "Orta", ProjectId = 3, DueDate = RelDate(-2) },
                new TaskItem { Id = 3, Title = "Mobil UI prototipini onaya sun", Completed = false, Status = "todo", Priority = "Yüksek", ProjectId = 2, DueDate = RelDate(1) },
                new TaskItem { Id = 4, Title = "Sunucu yedekleme politikasını güncelle", Completed = false, Status = "todo", Priority = "Düşük", ProjectId = 1, DueDate = RelDate(6) }
            );

            db.Transactions.AddRange(
                new TransactionRecord { Id = 1, Title = "Kurumsal Danışmanlık Geliri", Type = "income", Category = "Danışmanlık", Amount = 22000, Date = MonthDate(-3, 10), ProjectId = 3 },
                new TransactionRecord { Id = 2, Title = "Ofis & Yazılım Giderleri", Type = "expense", Category = "Ofis", Amount = 11500, Date = MonthDate(-3, 15) },
                new TransactionRecord { Id = 3, Title = "Web Sitesi Faz-1 Ödeme", Type = "income", Category = "Proje Ödemesi", Amount = 28000, Date = MonthDate(-2, 12), ProjectId = 1 },
                new TransactionRecord { Id = 4, Title = "Bulut ve Reklam Giderleri", Type = "expense", Category = "Pazarlama", Amount = 13200, Date = MonthDate(-2, 18), ProjectId = 1 },
                new TransactionRecord { Id = 5, Title = "Veri Analizi Teslimat Ödemesi", Type = "income", Category = "Proje Ödemesi", Amount = 28000, Date = MonthDate(-1, 8), ProjectId = 3 },
                new TransactionRecord { Id = 6, Title = "Tasarım Alt Yüklenici Gideri", Type = "expense", Category = "Personel", Amount = 9800, Date = MonthDate(-1, 20), ProjectId = 3 },
                new TransactionRecord { Id = 7, Title = "Web Sitesi Faz-2 Ön Ödeme", Type = "income", Category = "Proje Ödemesi", Amount = 32000, Date = MonthDate(0, 5), ProjectId = 1 },
                new TransactionRecord { Id = 8, Title = "Sunucu ve Bulut Lisansları", Type = "expense", Category = "Yazılım & Altyapı", Amount = 4200, Date = MonthDate(0, 9), ProjectId = 1 },
                new TransactionRecord { Id = 9, Title = "Ofis Kira ve Giderler", Type = "expense", Category = "Ofis", Amount = 9500, Date = MonthDate(0, 2) }
            );

            var currentMonth = DateTime.UtcNow.ToString("yyyy-MM");
            db.RecurringExpenses.AddRange(
                new RecurringExpense { Id = 1, Title = "Ofis Kirası", Category = "Ofis", Amount = 9500, DayOfMonth = 1, Active = true, LastAppliedMonth = currentMonth },
                new RecurringExpense { Id = 2, Title = "Bulut Sunucu & Altyapı", Category = "Yazılım & Altyapı", Amount = 4200, DayOfMonth = 10, Active = true, LastAppliedMonth = "" },
                new RecurringExpense { Id = 3, Title = "Muhasebe & Mali Müşavirlik", Category = "Vergi & Muhasebe", Amount = 3500, DayOfMonth = 15, Active = true, LastAppliedMonth = "" }
            );

            var inv1 = new Invoice
            {
                Id = 1,
                InvoiceNumber = "INV-2026-001",
                Type = "invoice",
                CustomerId = 1,
                CustomerName = "Ahmet Yılmaz - ABC Teknoloji",
                ProjectId = 1,
                ProjectName = "Web Sitesi Geliştirme",
                IssueDate = RelDate(-10),
                DueDate = RelDate(2),
                TaxRate = 20,
                Status = "Gönderildi",
                Items = new List<InvoiceLineItem>
                {
                    new() { Description = "UI/UX Tasarım ve Frontend Geliştirme", Qty = 1, UnitPrice = 25000 },
                    new() { Description = "SEO & Performans Optimizasyonu", Qty = 1, UnitPrice = 7000 }
                },
                Subtotal = 32000,
                TaxAmount = 6400,
                Total = 38400,
                Notes = "Ödeme vadesi fatura tarihinden itibaren 15 gündür."
            };
            var inv2 = new Invoice
            {
                Id = 2,
                InvoiceNumber = "TKL-2026-002",
                Type = "quote",
                CustomerId = 2,
                CustomerName = "Mehmet Demir - XYZ Yazılım",
                ProjectId = 2,
                ProjectName = "Mobil Uygulama",
                IssueDate = RelDate(-3),
                DueDate = RelDate(14),
                TaxRate = 20,
                Status = "Taslak",
                Items = new List<InvoiceLineItem>
                {
                    new() { Description = "iOS & Android Mobil Uygulama MVP", Qty = 1, UnitPrice = 65000 },
                    new() { Description = "API Entegrasyonu ve Yayınlama", Qty = 1, UnitPrice = 10000 }
                },
                Subtotal = 75000,
                TaxAmount = 15000,
                Total = 90000,
                Notes = "Teklif 30 gün geçerlidir."
            };
            db.Invoices.AddRange(inv1, inv2);

            db.Creators.AddRange(
                new Creator { Id = 1, Name = "Ece Karahan", Handle = "@ecetech", Platform = "YouTube", Category = "Teknoloji", Followers = 185000, EngagementRate = 6.4, RatePerPost = 24000, Email = "ece@ecetech.io", Status = "Aktif" },
                new Creator { Id = 2, Name = "Burak Aydın", Handle = "@burakvlogs", Platform = "Instagram", Category = "Yaşam & Seyahat", Followers = 320000, EngagementRate = 4.8, RatePerPost = 18500, Email = "burak@creatorhub.co", Status = "Aktif" },
                new Creator { Id = 3, Name = "Deniz Aksoy", Handle = "@denizbeauty", Platform = "TikTok", Category = "Güzellik & Moda", Followers = 540000, EngagementRate = 7.2, RatePerPost = 21000, Email = "deniz@aksoy.me", Status = "Aktif" }
            );

            db.Campaigns.AddRange(
                new Campaign
                {
                    Id = 1,
                    Name = "ABC Teknoloji Yeni Ürün Lansmanı",
                    BrandCustomerId = 1,
                    BrandName = "ABC Teknoloji",
                    CreatorId = 1,
                    CreatorName = "Ece Karahan (@ecetech)",
                    Budget = 40000,
                    CommissionRate = 20,
                    Status = "Yayında",
                    Deliverable = "1x YouTube İnceleme + 2x Shorts",
                    DeliverableDate = RelDate(3),
                    Views = 142000,
                    Clicks = 4850,
                    Conversions = 310,
                    Notes = "İlk 48 saatte hedef erişimin %85'ine ulaşıldı."
                },
                new Campaign
                {
                    Id = 2,
                    Name = "Nova Kozmetik Yaz Koleksiyonu",
                    BrandCustomerId = 4,
                    BrandName = "Nova Kozmetik",
                    CreatorId = 3,
                    CreatorName = "Deniz Aksoy (@denizbeauty)",
                    Budget = 35000,
                    CommissionRate = 25,
                    Status = "Planlama",
                    Deliverable = "3x TikTok Reels + Hikaye Serisi",
                    DeliverableDate = RelDate(9),
                    Views = 0,
                    Clicks = 0,
                    Conversions = 0,
                    Notes = "Ürün kiti kargolandı, çekim senaryosu onaylandı."
                }
            );

            db.AuditLogs.Add(new AuditLog
            {
                Id = 1,
                UserName = "Sistem",
                UserRole = "admin",
                Action = "INIT",
                Entity = "database",
                EntityId = "1",
                Summary = "ASP.NET Core + EF Core SQLite veritabanı örnek verilerle başlatıldı.",
                CreatedAt = now
            });

            db.SaveChanges();
        }
    }
}
