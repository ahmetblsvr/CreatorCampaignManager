import { useEffect, useMemo, useState } from "react";
import { useBusiness } from "../context/useBusiness";

const PAGE_SHORTCUTS = [
  { id: "dashboard", label: "Dashboard (Genel Bakış)", icon: "📊" },
  { id: "customers", label: "Müşteriler", icon: "👥" },
  { id: "projects", label: "Projeler", icon: "📁" },
  { id: "tasks", label: "Görevler & Kanban Panosu", icon: "✅" },
  { id: "calendar", label: "Takvim", icon: "📅" },
  { id: "finance", label: "Gelir-Gider & Sabit Giderler", icon: "💰" },
  { id: "invoices", label: "Fatura & Teklif", icon: "🧾" },
  { id: "campaigns", label: "Creator & Kampanya", icon: "🎬" },
  { id: "reports", label: "Raporlar ve Analizler", icon: "📈" },
  { id: "settings", label: "Ayarlar, Ekip & Audit Log", icon: "⚙️" }
];

function GlobalOverlays({ searchOpen, onCloseSearch, onNavigate }) {
  const {
    toasts,
    dismissToast,
    confirmState,
    closeConfirm,
    customers,
    projects,
    tasks,
    invoices,
    creators,
    campaigns
  } = useBusiness();

  const [query, setQuery] = useState("");

  useEffect(() => {
    function handleKey(e) {
      if (e.key === "Escape") {
        if (searchOpen) onCloseSearch();
        if (confirmState) closeConfirm();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [searchOpen, onCloseSearch, confirmState, closeConfirm]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return PAGE_SHORTCUTS.map(p => ({
        key: `page-${p.id}`,
        icon: p.icon,
        title: p.label,
        sub: "Sayfa",
        page: p.id
      }));
    }

    const found = [];

    PAGE_SHORTCUTS.filter(p => p.label.toLowerCase().includes(q)).forEach(p =>
      found.push({
        key: `page-${p.id}`,
        icon: p.icon,
        title: p.label,
        sub: "Sayfa",
        page: p.id
      })
    );

    customers
      .filter(
        c =>
          c.name.toLowerCase().includes(q) ||
          c.company.toLowerCase().includes(q)
      )
      .slice(0, 4)
      .forEach(c =>
        found.push({
          key: `cust-${c.id}`,
          icon: "👥",
          title: c.name,
          sub: `Müşteri · ${c.company}`,
          page: "customers"
        })
      );

    projects
      .filter(
        p =>
          p.name.toLowerCase().includes(q) ||
          (p.customer || "").toLowerCase().includes(q)
      )
      .slice(0, 4)
      .forEach(p =>
        found.push({
          key: `proj-${p.id}`,
          icon: "📁",
          title: p.name,
          sub: `Proje · ${p.status}`,
          page: "projects"
        })
      );

    tasks
      .filter(t => t.title.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach(t =>
        found.push({
          key: `task-${t.id}`,
          icon: "✅",
          title: t.title,
          sub: `Görev · ${t.priority}`,
          page: "tasks"
        })
      );

    invoices
      .filter(
        i =>
          i.invoiceNumber.toLowerCase().includes(q) ||
          i.customerName.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach(i =>
        found.push({
          key: `inv-${i.id}`,
          icon: "🧾",
          title: `${i.invoiceNumber} — ${i.customerName}`,
          sub: `Belge · ${i.status}`,
          page: "invoices"
        })
      );

    creators
      .filter(
        cr =>
          cr.name.toLowerCase().includes(q) ||
          cr.handle.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach(cr =>
        found.push({
          key: `cr-${cr.id}`,
          icon: "⭐",
          title: `${cr.name} (${cr.handle})`,
          sub: `Creator · ${cr.platform}`,
          page: "campaigns"
        })
      );

    campaigns
      .filter(
        cp =>
          cp.name.toLowerCase().includes(q) ||
          cp.brandName.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach(cp =>
        found.push({
          key: `cp-${cp.id}`,
          icon: "🎬",
          title: cp.name,
          sub: `Kampanya · ${cp.brandName}`,
          page: "campaigns"
        })
      );

    return found;
  }, [query, customers, projects, tasks, invoices, creators, campaigns]);

  async function handleConfirmOk() {
    const fn = confirmState?.onConfirm;
    closeConfirm();
    if (fn) await fn();
  }

  return (
    <>
      {/* Global Quick Search Modal (Ctrl+K) */}
      {searchOpen && (
        <div
          className="modal-backdrop"
          onClick={() => {
            setQuery("");
            onCloseSearch();
          }}
        >
          <div
            className="modal-card command-modal"
            onClick={e => e.stopPropagation()}
          >
            <input
              type="text"
              autoFocus
              className="command-input"
              placeholder="Sayfa, müşteri, proje, görev, fatura veya kampanya ara..."
              value={query}
              onChange={e => setQuery(e.target.value)}
            />

            <div className="command-results">
              {results.length === 0 ? (
                <div className="empty-state">Eşleşen sonuç bulunamadı.</div>
              ) : (
                results.map(item => (
                  <button
                    key={item.key}
                    type="button"
                    className="command-item"
                    onClick={() => {
                      onNavigate(item.page);
                      setQuery("");
                      onCloseSearch();
                    }}
                  >
                    <span className="command-icon">{item.icon}</span>
                    <div>
                      <strong>{item.title}</strong>
                      <span>{item.sub}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmState && (
        <div className="modal-backdrop" onClick={closeConfirm}>
          <div
            className="modal-card confirm-modal"
            onClick={e => e.stopPropagation()}
          >
            <h3>{confirmState.title}</h3>
            <p className="confirm-message">{confirmState.message}</p>
            <div className="confirm-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={closeConfirm}
              >
                Vazgeç
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={handleConfirmOk}
              >
                Evet, Onayla
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div className="toast-stack no-print" aria-live="polite">
          {toasts.map(toast => (
            <div
              key={toast.id}
              className={`toast-item toast-${toast.tone}`}
              onClick={() => dismissToast(toast.id)}
            >
              <span>{toast.message}</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default GlobalOverlays;
