# BizManager ASP.NET Core 8 Web API Dokümantasyonu

- **Temel Adres:** `http://localhost:3001`
- **Swagger UI:** `http://localhost:3001/swagger`
- **Veritabanı:** SQLite + Entity Framework Core 8 (`backend/data/bizmanager.sqlite`)
- **Postman Dosyaları:** [BizManager.postman_collection.json](./BizManager.postman_collection.json) ve [BizManager.postman_environment.json](./BizManager.postman_environment.json)

## Kimlik Doğrulama (JWT Bearer)

| Metot | Yol | Açıklama |
| :--- | :--- | :--- |
| `POST` | `/api/auth/login` | E-posta/şifre ile giriş yapar ve JWT Bearer token döner |
| `POST` | `/api/auth/register` | Yeni kullanıcı oluşturur |
| `POST` | `/api/auth/change-password` | Giriş yapan kullanıcının şifresini değiştirir |
| `GET` | `/api/auth/me` | `Authorization: Bearer <token>` ile aktif kullanıcıyı döner |
| `GET` | `/api/users` | Kullanıcı listesini döner |
| `POST` | `/api/users` | Yönetici yeni ekip üyesi veya yönetici ekler *(Admin)* |
| `PUT` | `/api/users/{id}` | Kullanıcı rolünü değiştirir *(Admin)* |
| `DELETE` | `/api/users/{id}` | Kullanıcı hesabını siler *(Admin — kendi veya son admin silinemez)* |

## Sistem, Ayarlar ve Audit Log

| Metot | Yol | Açıklama |
| :--- | :--- | :--- |
| `GET` | `/api/health` | ASP.NET Core & SQLite sağlık durumu |
| `GET` | `/api/summary` | Hesaplanmış genel KPI özeti |
| `GET` | `/api/bootstrap` | Tüm tabloların verisini tek istekte döner |
| `POST` | `/api/bootstrap` | JSON yedek verisini EF Core transaction ile geri yükler *(Admin)* |
| `GET` / `PUT` | `/api/settings` | Şirket profili, para birimi (`TRY`/`USD`/`EUR`) ve tema (`dark`/`light`) |
| `GET` | `/api/audit-logs` | Son 100 işlem geçmişi kaydını döner |

## CRUD Uç Noktaları

| Kaynak | Uç Nokta | Desteklenen Metotlar |
| :--- | :--- | :--- |
| Müşteriler | `/api/customers` | `GET`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` *(Admin)* |
| Müşteri Notları | `/api/customer-notes` | `GET`, `POST`, `DELETE /{id}` |
| Projeler | `/api/projects` | `GET`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` *(Admin)* |
| Görevler (Kanban) | `/api/tasks` | `GET`, `POST`, `PUT /{id}`, `DELETE /{id}` *(Admin)* |
| Gelir-Gider | `/api/transactions` | `GET`, `POST`, `PUT /{id}`, `DELETE /{id}` *(Admin)* |
| Tekrarlayan Giderler | `/api/recurring-expenses` | `GET`, `POST`, `PUT /{id}`, `DELETE /{id}` *(Admin)* |
| Faturalar & Teklifler | `/api/invoices` | `GET`, `POST`, `PUT /{id}`, `DELETE /{id}` *(Admin)* |
| Creator Havuzu | `/api/creators` | `GET`, `POST`, `PUT /{id}`, `DELETE /{id}` *(Admin)* |
| Marka Kampanyaları | `/api/campaigns` | `GET`, `POST`, `PUT /{id}`, `DELETE /{id}` *(Admin)* |
