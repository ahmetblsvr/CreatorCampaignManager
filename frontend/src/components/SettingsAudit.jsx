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
    createUser,
    updateUserRole,
    deleteUser,
    approveUser,
    rejectUser,
    changePassword,
    requestConfirm,
    notify,
    auditLogs
  } = useBusiness();

  const pendingUsers = users.filter(u => u.approvalStatus === "Pending");
  const activeUsers = users.filter(u => u.approvalStatus !== "Pending");

  // Company settings state
  const [companyName, setCompanyName] = useState(settings.companyName || "");
  const [companyAddress, setCompanyAddress] = useState(settings.companyAddress || "");
  const [taxNumber, setTaxNumber] = useState(settings.taxNumber || "");
  const [currency, setCurrency] = useState(settings.currency || "TRY");
  const [theme, setTheme] = useState(settings.theme || "dark");
  const [savedMsg, setSavedMsg] = useState("");

  // Add new team member state (Admin only)
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState("member");
  const [memberError, setMemberError] = useState("");

  // Change own password state
  const [currPass, setCurrPass] = useState("");
  const [nextPass, setNextPass] = useState("");
  const [passError, setPassError] = useState("");
  const [passMsg, setPassMsg] = useState("");

  // Audit log filter
  const [logSearch, setLogSearch] = useState("");

  async function handleSaveSettings(e) {
    e.preventDefault();
    if (!isAdmin) return;
    await updateSettings({
      companyName: companyName.trim() || "BizManager",
      companyAddress: companyAddress.trim(),
      taxNumber: taxNumber.trim(),
      currency,
      theme
    });
    setSavedMsg("Ayarlar kaydedildi ve tüm ekranlara uygulandı.");
    notify("Şirket ayarları kaydedildi.");
    setTimeout(() => setSavedMsg(""), 3000);
  }

  async function handleAddMember(e) {
    e.preventDefault();
    setMemberError("");
    if (!newName.trim() || !newEmail.trim() || newPassword.length < 4) {
      setMemberError("Ad soyad, e-posta ve en az 4 karakterli şifre zorunludur.");
      return;
    }
    try {
      await createUser({
        name: newName,
        email: newEmail,
        password: newPassword,
        role: newRole
      });
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setNewRole("member");
    } catch (err) {
      setMemberError(err.message || "Yeni üye eklenemedi.");
    }
  }

  function handleDeleteMember(u) {
    requestConfirm(
      "Üyeyi Kaldır",
      `"${u.name}" (${u.email}) hesabını ekipten kalıcı olarak silmek istiyor musunuz?`,
      async () => {
        try {
          await deleteUser(u.id);
        } catch (err) {
          notify(err.message || "Üye silinemedi.", "danger");
        }
      }
    );
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    setPassError("");
    setPassMsg("");
    if (!currPass || nextPass.length < 4) {
      setPassError("Mevcut şifrenizi ve en az 4 karakterli yeni şifrenizi girin.");
      return;
    }
    try {
      const res = await changePassword(currPass, nextPass);
      setPassMsg(res?.message || "Şifreniz güncellendi.");
      setCurrPass("");
      setNextPass("");
    } catch (err) {
      setPassError(err.message || "Şifre değiştirilemedi.");
    }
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
            {!isAdmin && (
              <span className="badge badge-warning">Yalnızca Yönetici</span>
            )}
          </div>

          {savedMsg && <div className="form-success">{savedMsg}</div>}

          <form className="settings-form" onSubmit={handleSaveSettings}>
            <label className="settings-field">
              <span>Şirket / Ajans Adı</span>
              <input
                type="text"
                disabled={!isAdmin}
                value={companyName}
                onChange={e => setCompanyName(e.target.value)}
                placeholder="Örn: BizManager Studio"
              />
            </label>

            <label className="settings-field">
              <span>Vergi / VKN Numarası (PDF Faturalarda Görünür)</span>
              <input
                type="text"
                disabled={!isAdmin}
                value={taxNumber}
                onChange={e => setTaxNumber(e.target.value)}
                placeholder="TR 123 456 7890"
              />
            </label>

            <label className="settings-field">
              <span>Şirket Adresi</span>
              <textarea
                rows={2}
                disabled={!isAdmin}
                value={companyAddress}
                onChange={e => setCompanyAddress(e.target.value)}
                placeholder="Şirket adresi..."
              />
            </label>

            <div className="settings-row-2">
              <label className="settings-field">
                <span>Para Birimi</span>
                <select
                  disabled={!isAdmin}
                  value={currency}
                  onChange={e => setCurrency(e.target.value)}
                >
                  <option value="TRY">Türk Lirası (TL)</option>
                  <option value="USD">ABD Doları ($)</option>
                  <option value="EUR">Euro (€)</option>
                </select>
              </label>

              <label className="settings-field">
                <span>Varsayılan Tema</span>
                <select
                  disabled={!isAdmin}
                  value={theme}
                  onChange={e => setTheme(e.target.value)}
                >
                  <option value="dark">Koyu Tema (Dark)</option>
                  <option value="light">Açık Tema (Light)</option>
                </select>
              </label>
            </div>

            <div>
              <button type="submit" disabled={!isAdmin}>
                Ayarları Kaydet
              </button>
            </div>
          </form>

          <div className="panel-divider" />

          <h4 style={{ marginBottom: 10 }}>🔒 Şifremi Değiştir</h4>
          {passError && <div className="form-error">{passError}</div>}
          {passMsg && <div className="form-success">{passMsg}</div>}
          <form className="password-form" onSubmit={handlePasswordSubmit}>
            <input
              type="password"
              placeholder="Mevcut şifre"
              value={currPass}
              onChange={e => setCurrPass(e.target.value)}
            />
            <input
              type="password"
              placeholder="Yeni şifre (en az 4 karakter)"
              value={nextPass}
              onChange={e => setNextPass(e.target.value)}
            />
            <button type="submit" className="btn-secondary">
              Şifreyi Güncelle
            </button>
          </form>
        </div>

        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h3>Ekip ve Rol Yönetimi ({users.length})</h3>
              <p className="panel-subtitle">
                Yöneticiler yeni üye ekleyebilir, rol değiştirebilir veya üye silebilir.
              </p>
            </div>
            <span className={`badge ${isAdmin ? "badge-success" : "badge-info"}`}>
              Rolünüz: {isAdmin ? "Yönetici" : "Ekip Üyesi"}
            </span>
          </div>

          {isAdmin && pendingUsers.length > 0 && (
            <div className="pending-approvals-box">
              <h4>⏳ Onay Bekleyen Hesap Başvuruları ({pendingUsers.length})</h4>
              <div className="mini-list">
                {pendingUsers.map(u => (
                  <div className="mini-row" key={u.id}>
                    <div>
                      <div className="mini-row-title">{u.name}</div>
                      <div className="mini-row-sub">
                        {u.email} · Başvuru: {formatDateTime(u.createdAt)}
                      </div>
                    </div>
                    <div className="member-row-actions">
                      <button
                        type="button"
                        className="btn-success btn-sm"
                        onClick={() => approveUser(u.id)}
                      >
                        Onayla
                      </button>
                      <button
                        type="button"
                        className="btn-danger btn-sm"
                        onClick={() => rejectUser(u.id)}
                      >
                        Reddet
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isAdmin && (
            <form className="add-member-box" onSubmit={handleAddMember}>
              <h4>➕ Yeni Üye Ekle</h4>
              {memberError && <div className="form-error">{memberError}</div>}
              <div className="add-member-grid">
                <input
                  type="text"
                  placeholder="Ad Soyad *"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                />
                <input
                  type="email"
                  placeholder="E-posta *"
                  value={newEmail}
                  onChange={e => setNewEmail(e.target.value)}
                />
                <input
                  type="password"
                  placeholder="Geçici şifre *"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                />
                <select
                  value={newRole}
                  onChange={e => setNewRole(e.target.value)}
                >
                  <option value="member">Ekip Üyesi</option>
                  <option value="admin">Yönetici (Admin)</option>
                </select>
              </div>
              <button type="submit" className="btn-success btn-sm">
                Üyeyi Ekibe Ekle
              </button>
            </form>
          )}

          <div className="mini-list">
            {activeUsers.map(u => {
              const isRejected = u.approvalStatus === "Rejected";
              return (
                <div className="mini-row" key={u.id}>
                  <div>
                    <div className="mini-row-title">
                      {u.name} {currentUser?.id === u.id ? "(Siz)" : ""}{" "}
                      {isRejected && (
                        <span className="badge badge-danger">Reddedildi</span>
                      )}
                    </div>
                    <div className="mini-row-sub">{u.email}</div>
                  </div>
                  <div className="member-row-actions">
                    {isAdmin && currentUser?.id !== u.id ? (
                      <>
                        {isRejected ? (
                          <button
                            type="button"
                            className="btn-success btn-sm"
                            onClick={() => approveUser(u.id)}
                          >
                            Onayla
                          </button>
                        ) : (
                          <select
                            value={u.role}
                            onChange={e => updateUserRole(u.id, e.target.value)}
                            aria-label={`${u.name} rolü`}
                          >
                            <option value="admin">Yönetici</option>
                            <option value="member">Ekip Üyesi</option>
                          </select>
                        )}
                        <button
                          type="button"
                          className="btn-danger btn-sm"
                          onClick={() => handleDeleteMember(u)}
                        >
                          Sil
                        </button>
                      </>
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
                </div>
              );
            })}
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
            style={{ width: "100%", maxWidth: 280 }}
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
