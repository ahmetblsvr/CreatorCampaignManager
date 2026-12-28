import { useState } from "react";
import { useBusiness } from "../context/useBusiness";
import { formatDateTime } from "../utils/format";
import "./SettingsAudit.css";

function SettingsAudit() {
  const {
    settings,
    updateSettings,
    users,
    currentUser,
    isAdmin,
    updateUserRole,
    auditLogs
  } = useBusiness();

  const [companyName, setCompanyName] = useState(settings.companyName || "");
  const [companyAddress, setCompanyAddress] = useState(settings.companyAddress || "");
  const [taxNumber, setTaxNumber] = useState(settings.taxNumber || "");
  const [currency, setCurrency] = useState(settings.currency || "TRY");
  const [theme, setTheme] = useState(settings.theme || "dark");
  const [savedMsg, setSavedMsg] = useState("");
  const [logSearch, setLogSearch] = useState("");

  async function handleSaveSettings(e) {
    e.preventDefault();
    await updateSettings({
      companyName: companyName.trim() || "BizManager",
      companyAddress: companyAddress.trim(),
      taxNumber: taxNumber.trim(),
      currency,
      theme
    });
    setSavedMsg("Ayarlar kaydedildi ve tüm ekranlara uygulandı.");
    setTimeout(() => setSavedMsg(""), 3000);
  }

  const filteredLogs = auditLogs.filter(log => {
    const q = logSearch.toLowerCase();
    return (
      (log.summary || "").toLowerCase().includes(q) ||
      (log.userName || "").toLowerCase().includes(q) ||
      (log.entity || "").toLowerCase().includes(q) ||
      (log.action || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="settings-page">
      <div className="settings-grid">
        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h3>Şirket Profili ve Görünüm Ayarları</h3>
              <p className="panel-subtitle">
                Fatura başlığı, para birimi ve açık/koyu tema tercihleri.
              </p>
            </div>
          </div>

          {savedMsg && <div className="form-success">{savedMsg}</div>}

          <form className="settings-form" onSubmit={handleSaveSettings}>
            <label className="settings-field">
              <span>Şirket / Ajans Adı</span>
              <input
                type="text"
                value={companyName}
                onChange={e => setCompanyName(e.target.value)}
                placeholder="Örn: BizManager Studio"
              />
            </label>

            <label className="settings-field">
              <span>Vergi / VKN Numarası (PDF Faturalarda Görünür)</span>
              <input
                type="text"
                value={taxNumber}
                onChange={e => setTaxNumber(e.target.value)}
                placeholder="TR 123 456 7890"
              />
            </label>

            <label className="settings-field">
              <span>Şirket Adresi</span>
              <textarea
                rows={2}
                value={companyAddress}
                onChange={e => setCompanyAddress(e.target.value)}
                placeholder="Şirket adresi..."
              />
            </label>

            <div className="settings-row-2">
              <label className="settings-field">
                <span>Para Birimi</span>
                <select
                  value={currency}
                  onChange={e => setCurrency(e.target.value)}
                >
                  <option value="TRY">Türk Lirası (TL)</option>
                  <option value="USD">ABD Doları ($)</option>
                  <option value="EUR">Euro (€)</option>
                </select>
              </label>

              <label className="settings-field">
                <span>Tema</span>
                <select value={theme} onChange={e => setTheme(e.target.value)}>
                  <option value="dark">Koyu Tema (Dark)</option>
                  <option value="light">Açık Tema (Light)</option>
                </select>
              </label>
            </div>

            <div>
              <button type="submit">Ayarları Kaydet</button>
            </div>
          </form>
        </div>

        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h3>Ekip ve Rol Yönetimi ({users.length})</h3>
              <p className="panel-subtitle">
                Yöneticiler silme ve rol değiştirme yetkisine sahiptir.
              </p>
            </div>
            <span className={`badge ${isAdmin ? "badge-success" : "badge-info"}`}>
              Rolünüz: {isAdmin ? "Yönetici" : "Ekip Üyesi"}
            </span>
          </div>

          <div className="mini-list">
            {users.map(u => (
              <div className="mini-row" key={u.id}>
                <div>
                  <div className="mini-row-title">
                    {u.name} {currentUser?.id === u.id ? "(Siz)" : ""}
                  </div>
                  <div className="mini-row-sub">{u.email}</div>
                </div>
                {isAdmin && currentUser?.id !== u.id ? (
                  <select
                    value={u.role}
                    onChange={e => updateUserRole(u.id, e.target.value)}
                    aria-label={`${u.name} rolü`}
                  >
                    <option value="admin">Yönetici</option>
                    <option value="member">Ekip Üyesi</option>
                  </select>
                ) : (
                  <span
                    className={`badge ${
                      u.role === "admin" ? "badge-success" : "badge-neutral"
                    }`}
                  >
                    {u.role === "admin" ? "Yönetici" : "Ekip Üyesi"}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h3>İşlem Geçmişi / Audit Log ({filteredLogs.length})</h3>
            <p className="panel-subtitle">
              Kim, ne zaman, hangi kaydı oluşturdu veya değiştirdi.
            </p>
          </div>
          <input
            type="text"
            placeholder="İşlem, kullanıcı veya modül ara..."
            value={logSearch}
            onChange={e => setLogSearch(e.target.value)}
            style={{ minWidth: 240 }}
          />
        </div>

        {filteredLogs.length === 0 ? (
          <div className="empty-state">Kayıt bulunamadı.</div>
        ) : (
          <div className="table-wrap">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Tarih</th>
                  <th>Kullanıcı</th>
                  <th>İşlem</th>
                  <th>Modül</th>
                  <th>Özet</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.slice(0, 40).map(log => (
                  <tr key={log.id}>
                    <td style={{ whiteSpace: "nowrap" }}>
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td>
                      <strong>{log.userName}</strong>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          log.action === "DELETE"
                            ? "badge-danger"
                            : log.action === "CREATE"
                              ? "badge-success"
                              : "badge-info"
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td>{log.entity}</td>
                    <td>{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default SettingsAudit;
