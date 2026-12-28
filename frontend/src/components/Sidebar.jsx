import { useBusiness } from "../context/useBusiness";

const NAV_GROUPS = [
  {
    title: "Operasyon",
    items: [
      { id: "dashboard", label: "Dashboard", icon: "📊" },
      { id: "customers", label: "Müşteriler", icon: "👥", countKey: "totalCustomers" },
      { id: "projects", label: "Projeler", icon: "📁", countKey: "totalProjects" },
      { id: "tasks", label: "Görevler & Kanban", icon: "✅", countKey: "totalTasks" },
      { id: "calendar", label: "Takvim", icon: "📅" }
    ]
  },
  {
    title: "Finans & Ajans",
    items: [
      { id: "finance", label: "Gelir-Gider", icon: "💰" },
      { id: "invoices", label: "Fatura & Teklif", icon: "🧾", countKey: "totalInvoices" },
      { id: "campaigns", label: "Creator & Kampanya", icon: "🎬", countKey: "totalCampaigns" },
      { id: "reports", label: "Raporlar", icon: "📈" }
    ]
  },
  {
    title: "Sistem",
    items: [{ id: "settings", label: "Ayarlar & Ekip", icon: "⚙️" }]
  }
];

function Sidebar({ activePage, onNavigate, isOpen, onClose }) {
  const { stats, settings } = useBusiness();
  const brandTitle = settings.companyName || "BizManager";

  function handleSelect(pageId) {
    onNavigate(pageId);
    onClose();
  }

  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} />}
      <aside className={`sidebar ${isOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">{brandTitle[0]?.toUpperCase() || "B"}</div>
          <div style={{ minWidth: 0 }}>
            <h2 title={brandTitle}>{brandTitle}</h2>
            <span>Şirket & Ajans Paneli</span>
          </div>
        </div>

        <nav aria-label="Ana Menü">
          {NAV_GROUPS.map(group => (
            <div key={group.title}>
              <div className="nav-group-label">{group.title}</div>
              {group.items.map(item => (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${activePage === item.id ? "active" : ""}`}
                  onClick={() => handleSelect(item.id)}
                >
                  <span className="nav-item-label">
                    <span className="nav-icon" aria-hidden="true">
                      {item.icon}
                    </span>
                    {item.label}
                  </span>
                  {item.countKey && (
                    <span className="nav-badge">{stats[item.countKey]}</span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span>BizManager v2.0 · ASP.NET Core & EF SQLite</span>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
