# BizManager — Creator Campaign & Business Manager

Full-stack şirket, finans ve içerik üretici (creator) kampanya yönetim uygulaması.

## Teknoloji Yığını

- **Frontend:** React 19 + JavaScript + Vite
- **Backend:** C# + ASP.NET Core 8 Web API (JWT Bearer Auth + Swagger/OpenAPI)
- **Veritabanı:** SQLite + Entity Framework Core 8 (`AppDbContext`)
- **API Testleri:** Postman Koleksiyonu (`docs/BizManager.postman_collection.json`) + Swagger UI (`/swagger`)
- **Versiyon Kontrolü:** Git + GitHub

## Özellikler

- **Genel Bakış (Dashboard) & Bildirim Zili:** Canlı KPI kartları, yaklaşan/geciken teslim tarihleri için üst bar uyarı rozeti.
- **Müşteri Yönetimi & CRM Detayları:** Müşteri ekleme/düzenleme/silme, durum filtreleme, detay modalında bağlı projeler, tahsil edilen ciro, faturalar ve tarihli görüşme notları.
- **Proje Yönetimi:** Müşteriye bağlı proje, bütçe, teslim tarihi ve hızlı durum takibi.
- **Görevler & Sürükle-Bırak Kanban Panosu:** Liste ve 3 sütunlu Kanban (`Yapılacak`, `Devam Ediyor`, `Tamamlandı`) görünümü, HTML5 drag-and-drop.
- **Takvim:** Proje teslimleri, görev son tarihleri, fatura vadeleri ve kampanya içerik teslimleri.
- **Gelir-Gider & Tekrarlayan Giderler:** Nakit akışı yönetimi ve aylık sabit giderleri tek tıkla ilgili aya işleme.
- **Fatura & Teklif Oluşturucu (PDF):** Çok kalemli teklif/fatura, otomatik KDV hesaplama, yazdırılabilir PDF önizleme, `Ödendi` işaretlenince otomatik Gelir kaydı.
- **Creator Havuzu & Marka Kampanyaları:** İçerik üretici portföyü, kampanya bütçesi, ajans komisyonu (%), creator ödemesi, erişim/tıklama/dönüşüm, CTR/CPM ve tek tıkla komisyonu gelire işleme.
- **Raporlar & Yedekleme:** 6 aylık SVG nakit akışı trend grafiği, Proje Kârlılık Analizi, Excel uyumlu CSV dışa aktarma ve tam JSON yedekleme/geri yükleme.
- **Kimlik Doğrulama, Roller & Audit Log:** PBKDF2 şifre hashleme, JWT Bearer token, `admin` / `member` yetki kontrolü, tüm değişiklikleri kaydeden işlem geçmişi, Açık/Koyu tema ve para birimi (`TL`/`$`/`€`) ayarları.

## Proje Yapısı

```text
CreatorCampaignManager/
├── backend/                          # C# + ASP.NET Core 8 Web API
│   ├── BizManager.Api.csproj
│   ├── Program.cs                    # DI, EF Core SQLite, JWT Auth, Swagger, Static SPA
│   ├── Controllers/                  # Auth, System, Customers, Projects, Tasks, Finance, Campaigns
│   ├── Data/                         # AppDbContext & DbInitializer (seed)
│   ├── Models/                       # EF Core Entity modelleri & DTO'lar
│   └── Services/                     # AuthService (PBKDF2 + JWT) & AuditService
├── frontend/                         # React + JavaScript + Vite
│   └── src/
│       ├── context/                  # Merkezi durum ve API senkronizasyonu
│       ├── services/                 # HTTP istemci katmanı
│       └── components/               # Tüm ekranlar
└── docs/
    ├── API.md                        # REST API uç nokta dokümantasyonu
    ├── BizManager.postman_collection.json
    └── BizManager.postman_environment.json
```

## Kurulum ve Çalıştırma

### 1. Backend (ASP.NET Core 8 + EF Core SQLite)
```bash
cd backend
dotnet run
```
- API & Arayüz: `http://localhost:3001`
- Swagger UI: `http://localhost:3001/swagger`
- SQLite veritabanı `backend/data/bizmanager.sqlite` konumunda otomatik oluşturulur ve örnek verilerle tohumlanır.

### 2. Frontend (React + Vite Geliştirme Sunucusu)
```bash
cd frontend
npm install
npm run dev
```
- Geliştirme Arayüzü: `http://localhost:5173` (`/api` istekleri otomatik olarak `http://localhost:3001` adresine yönlendirilir).

### 3. Postman ile API Testleri
1. Postman'de **Import** diyerek `docs/BizManager.postman_collection.json` ve `docs/BizManager.postman_environment.json` dosyalarını içe aktarın.
2. Sağ üstten **BizManager Local (ASP.NET Core)** ortamını seçin.
3. Önce **2. Kimlik Doğrulama → Admin Girişi** isteğini çalıştırın (JWT token otomatik olarak `{{token}}` değişkenine kaydedilir).
4. Koleksiyonun tamamını **Run Collection** ile otomatik test edebilirsiniz.

## Demo Giriş Bilgileri

- **Yönetici (Admin):** `admin@bizmanager.com` / `admin123`
- **Ekip Üyesi (Member):** `ekip@bizmanager.com` / `ekip123`
