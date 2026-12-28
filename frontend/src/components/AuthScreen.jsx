import { useState } from "react";
import { useBusiness } from "../context/useBusiness";
import "./AuthScreen.css";

function AuthScreen() {
  const { login, register, settings, backendConnected } = useBusiness();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("admin@bizmanager.com");
  const [password, setPassword] = useState("admin123");
  const [role, setRole] = useState("member");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        if (!name.trim() || !email.trim() || password.length < 4) {
          throw new Error("Ad, e-posta ve en az 4 karakterli şifre zorunludur.");
        }
        await register(name, email, password, role);
      }
    } catch (err) {
      setError(err.message || "İşlem gerçekleştirilemedi.");
    } finally {
      setLoading(false);
    }
  }

  async function quickLogin(demoEmail, demoPass) {
    setError("");
    setLoading(true);
    try {
      await login(demoEmail, demoPass);
    } catch (err) {
      setError(err.message || "Giriş başarısız.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-mark">B</div>
          <div>
            <h1>{settings.companyName || "BizManager"}</h1>
            <p>Şirket, Finans ve Creator Kampanya Yönetim Platformu</p>
          </div>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${mode === "login" ? "active" : ""}`}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            Giriş Yap
          </button>
          <button
            type="button"
            className={`auth-tab ${mode === "register" ? "active" : ""}`}
            onClick={() => {
              setMode("register");
              setError("");
              setEmail("");
              setPassword("");
            }}
          >
            Yeni Hesap
          </button>
        </div>

        {error && <div className="form-error">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === "register" && (
            <label className="auth-field">
              <span>Ad Soyad</span>
              <input
                type="text"
                placeholder="Örn: Deniz Yılmaz"
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </label>
          )}

          <label className="auth-field">
            <span>E-posta</span>
            <input
              type="email"
              placeholder="ornek@sirket.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </label>

          <label className="auth-field">
            <span>Şifre</span>
            <input
              type="password"
              placeholder="••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
          </label>

          {mode === "register" && (
            <label className="auth-field">
              <span>Rol</span>
              <select value={role} onChange={e => setRole(e.target.value)}>
                <option value="member">Ekip Üyesi (Ekleme / Düzenleme)</option>
                <option value="admin">Yönetici (Tam Yetki)</option>
              </select>
            </label>
          )}

          <button type="submit" disabled={loading}>
            {loading
              ? "İşleniyor..."
              : mode === "login"
                ? "Panele Giriş Yap"
                : "Hesap Oluştur"}
          </button>
        </form>

        <div className="auth-demo">
          <p className="auth-demo-title">Hızlı Demo Girişi</p>
          <div className="auth-demo-buttons">
            <button
              type="button"
              className="btn-secondary btn-sm"
              disabled={loading}
              onClick={() => quickLogin("admin@bizmanager.com", "admin123")}
            >
              👑 Yönetici (Admin)
            </button>
            <button
              type="button"
              className="btn-secondary btn-sm"
              disabled={loading}
              onClick={() => quickLogin("ekip@bizmanager.com", "ekip123")}
            >
              👤 Ekip Üyesi
            </button>
          </div>
          <p className="auth-mode-note">
            Bağlantı:{" "}
            <strong>
              {backendConnected ? "ASP.NET Core + EF Core SQLite Aktif" : "Yerel Mod (localStorage)"}
            </strong>
          </p>
        </div>
      </div>
    </div>
  );
}

export default AuthScreen;
