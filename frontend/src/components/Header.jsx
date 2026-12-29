import { useEffect, useRef, useState } from "react";
import { useBusiness } from "../context/useBusiness";

const PAGE_META = {
  dashboard: {
    title: "Genel Bakış",
    subtitle: "Şirketinin müşteri, proje, finans ve kampanya durumu."
  },
  customers: {
    title: "Müşteri Yönetimi",
    subtitle: "Müşteri portföyü, detay çekmecesi ve görüşme notları."
  },
  projects: {
    title: "Proje Yönetimi",
    subtitle: "Projeler, bütçeler, teslim tarihleri ve durum takibi."
  },
  tasks: {
    title: "Görevler & Kanban Panosu",
    subtitle: "Liste veya sürükle-bırak Kanban görünümüyle görev yönetimi."
  },
  calendar: {
    title: "Takvim & Yaklaşan Tarihler",
    subtitle: "Proje, görev, fatura ve kampanya teslim tarihlerini tek takvimde gör."
  },
  finance: {
    title: "Gelir-Gider & Sabit Giderler",
    subtitle: "Nakit akışı, abonelikler ve tekrarlayan gider otomasyonu."
  },
  invoices: {
    title: "Fatura & Teklif Oluşturucu",
    subtitle: "KDV hesaplamalı teklif/fatura oluştur, PDF yazdır, tahsilatı otomatik işle."
  },
  campaigns: {
    title: "Creator Havuzu & Marka Kampanyaları",
    subtitle: "İçerik üreticileri, kampanya bütçeleri, komisyon ve erişim/ROI metrikleri."
  },
  reports: {
    title: "Raporlar ve Analizler",
    subtitle: "Aylık gelir-gider trendi, proje kârlılığı ve CSV/JSON dışa aktarım."
  },
  settings: {
    title: "Ayarlar, Ekip & İşlem Geçmişi",
    subtitle: "Şirket profili, üye ekleme/roller, şifre ve audit log."
  }
};

function Header({ activePage, onToggleMenu, onNavigate, onOpenSearch }) {
  const {
    backendConnected,
    settings,
    toggleTheme,
    notifications,
    currentUser,
    logout
  } = useBusiness();
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === "Escape") setNotifOpen(false);
    }
    if (notifOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
      document.addEventListener("keydown", handleEsc);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [notifOpen]);

  const meta = PAGE_META[activePage] || PAGE_META.dashboard;
  const initials = (currentUser?.name || "A")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0].toUpperCase())
    .join("");

  return (
    <header className="top-header">
      <div className="header-left">
        <button
          type="button"
          className="menu-toggle"
          onClick={onToggleMenu}
          aria-label="Menüyü aç"
        >
          ☰
        </button>
        <div className="header-title-wrap">
          <h2>{meta.title}</h2>
          <p>{meta.subtitle}</p>
        </div>
      </div>

      <div className="header-right">
        <button
          type="button"
          className="quick-search-btn"
          onClick={onOpenSearch}
          title="Hızlı arama (Ctrl+K)"
        >
          <span>🔍 Ara...</span>
          <kbd>Ctrl+K</kbd>
        </button>

        <button
          type="button"
          className="icon-btn mobile-search-btn"
          onClick={onOpenSearch}
          title="Hızlı arama"
          aria-label="Hızlı arama"
        >
          🔍
        </button>

        <div
          className={`sync-pill ${backendConnected ? "online" : "local"}`}
          title={
            backendConnected
              ? "ASP.NET Core + EF Core SQLite API sunucusuna bağlı"
              : "Yerel tarayıcı depolama modu"
          }
        >
          <span className="sync-dot" />
          {backendConnected ? "ASP.NET + SQLite" : "Yerel Mod"}
        </div>

        <button
          type="button"
          className="icon-btn"
          onClick={toggleTheme}
          title={settings.theme === "dark" ? "Açık temaya geç" : "Koyu temaya geç"}
          aria-label="Tema değiştir"
        >
          {settings.theme === "dark" ? "☀️" : "🌙"}
        </button>

        <div className="notif-wrapper" ref={notifRef}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setNotifOpen(prev => !prev)}
            title="Yaklaşan ve geciken tarihler"
            aria-label="Bildirimler"
          >
            🔔
            {notifications.length > 0 && (
              <span className="notif-count">{notifications.length}</span>
            )}
          </button>

          {notifOpen && (
            <div className="notif-dropdown">
              <div className="notif-dropdown-header">
                <strong>Bildirimler ({notifications.length})</strong>
                <button
                  type="button"
                  className="link-button"
                  onClick={() => {
                    setNotifOpen(false);
                    onNavigate("calendar");
                  }}
                >
                  Takvimi Aç
                </button>
              </div>

              {notifications.length === 0 ? (
                <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                  Yaklaşan kritik veya geciken tarih bulunmuyor.
                </p>
              ) : (
                notifications.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    className={`notif-item ${item.severity}`}
                    onClick={() => {
                      setNotifOpen(false);
                      onNavigate(item.page);
                    }}
                  >
                    <strong>{item.title}</strong>
                    <span>{item.detail}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div className="user-info">
          <div className="user-meta">
            <strong>{currentUser?.name || "Yönetici"}</strong>
            <span>{currentUser?.role === "admin" ? "Yönetici" : "Ekip Üyesi"}</span>
          </div>
          <div className="user-avatar">{initials}</div>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={logout}
            title="Oturumu kapat"
          >
            Çıkış
          </button>
        </div>
      </div>
    </header>
  );
}

export default Header;
