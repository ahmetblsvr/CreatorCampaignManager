import { useBusiness } from "../context/useBusiness";
import StatCard from "./StatCard";

function getStatusBadgeClass(status) {
  if (status === "Tamamlandı" || status === "Yayında") return "badge-success";
  if (status === "Devam Ediyor") return "badge-info";
  return "badge-warning";
}

function getPriorityBadgeClass(priority) {
  if (priority === "Yüksek") return "badge-danger";
  if (priority === "Düşük") return "badge-neutral";
  return "badge-warning";
}

function Dashboard({ onNavigate }) {
  const {
    projects,
    tasks,
    transactions,
    campaigns,
    stats,
    notifications,
    toggleTask,
    formatCurrency
  } = useBusiness();

  const completionPercent =
    stats.totalTasks > 0
      ? Math.round((stats.completedTasks / stats.totalTasks) * 100)
      : 0;

  const recentProjects = projects.slice(0, 4);
  const pendingTasks = tasks.filter(t => !t.completed).slice(0, 5);
  const recentTransactions = [...transactions]
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
    .slice(0, 4);

  return (
    <div>
      <div className="stats-grid">
        <StatCard
          title="Toplam Müşteri"
          value={stats.totalCustomers}
          description={`${stats.activeCustomers} aktif müşteri`}
          accent="info"
          onClick={() => onNavigate("customers")}
        />

        <StatCard
          title="Aktif Proje"
          value={stats.activeProjects}
          description={`Toplam bütçe: ${formatCurrency(stats.totalProjectBudget)}`}
          accent="warning"
          onClick={() => onNavigate("projects")}
        />

        <StatCard
          title="Net Bakiye"
          value={formatCurrency(stats.netBalance)}
          description={`Bekleyen fatura: ${formatCurrency(stats.pendingInvoicesTotal)}`}
          accent={stats.netBalance >= 0 ? "success" : "danger"}
          onClick={() => onNavigate("finance")}
        />

        <StatCard
          title="Aktif Kampanya"
          value={stats.activeCampaigns}
          description={`${stats.totalCreators} creator · Komisyon: ${formatCurrency(stats.totalCampaignCommission)}`}
          accent="default"
          onClick={() => onNavigate("campaigns")}
        />
      </div>

      {notifications.length > 0 && (
        <div className="panel-card" style={{ marginBottom: 18 }}>
          <div className="panel-header" style={{ marginBottom: 12 }}>
            <div>
              <h3>🔔 Yaklaşan ve Geciken İşler ({notifications.length})</h3>
              <p className="panel-subtitle">
                3 gün içinde biten veya geciken görev, fatura ve kampanya teslimleri
              </p>
            </div>
            <button
              type="button"
              className="link-button"
              onClick={() => onNavigate("calendar")}
            >
              Takvimde Gör →
            </button>
          </div>
          <div className="mini-list">
            {notifications.slice(0, 3).map(alert => (
              <div className="mini-row" key={alert.id}>
                <div>
                  <div className="mini-row-title">{alert.title}</div>
                  <div className="mini-row-sub">{alert.detail}</div>
                </div>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={() => onNavigate(alert.page)}
                >
                  İncele
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="dashboard-grid">
        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h3>Projeler ve Kampanyalar</h3>
              <p className="panel-subtitle">
                Güncel müşteri projeleri ve yayındaki marka kampanyaları
              </p>
            </div>
            <button
              type="button"
              className="link-button"
              onClick={() => onNavigate("projects")}
            >
              Tüm Projeler →
            </button>
          </div>

          {recentProjects.length === 0 ? (
            <div className="empty-state">Henüz proje eklenmedi.</div>
          ) : (
            <div className="mini-list">
              {recentProjects.map(project => (
                <div className="mini-row" key={project.id}>
                  <div>
                    <div className="mini-row-title">{project.name}</div>
                    <div className="mini-row-sub">
                      {project.customer} · {formatCurrency(project.budget)}
                    </div>
                  </div>
                  <span
                    className={`badge ${getStatusBadgeClass(project.status)}`}
                  >
                    {project.status}
                  </span>
                </div>
              ))}
              {campaigns.slice(0, 2).map(cp => (
                <div className="mini-row" key={`cp-${cp.id}`}>
                  <div>
                    <div className="mini-row-title">🎬 {cp.name}</div>
                    <div className="mini-row-sub">
                      {cp.brandName} × {cp.creatorName} · {formatCurrency(cp.budget)}
                    </div>
                  </div>
                  <span className={`badge ${getStatusBadgeClass(cp.status)}`}>
                    {cp.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h3>Bekleyen Görevler</h3>
              <p className="panel-subtitle">
                Tamamlanma: {stats.completedTasks}/{stats.totalTasks} (%{completionPercent})
              </p>
            </div>
            <button
              type="button"
              className="link-button"
              onClick={() => onNavigate("tasks")}
            >
              Kanban Panosu →
            </button>
          </div>

          <div className="progress-track" style={{ marginBottom: 14 }}>
            <div
              className="progress-fill"
              style={{ width: `${completionPercent}%` }}
            />
          </div>

          {pendingTasks.length === 0 ? (
            <div className="empty-state">Harika! Bekleyen görev kalmadı.</div>
          ) : (
            <div className="mini-list">
              {pendingTasks.map(task => (
                <div className="mini-row" key={task.id}>
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      cursor: "pointer",
                      flex: 1
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => toggleTask(task.id)}
                    />
                    <div>
                      <div className="mini-row-title">{task.title}</div>
                      {task.dueDate && (
                        <div className="mini-row-sub">Son tarih: {task.dueDate}</div>
                      )}
                    </div>
                  </label>
                  <span
                    className={`badge ${getPriorityBadgeClass(task.priority)}`}
                  >
                    {task.priority}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h3>Son Finansal Hareketler</h3>
            <p className="panel-subtitle">Gelir, gider ve nakit dengesi özeti</p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className="link-button"
              onClick={() => onNavigate("invoices")}
            >
              Fatura Oluştur
            </button>
            <button
              type="button"
              className="link-button"
              onClick={() => onNavigate("finance")}
            >
              Gelir-Gider →
            </button>
          </div>
        </div>

        <div className="finance-strip">
          <div className="finance-box">
            <span>Toplam Gelir</span>
            <strong className="text-success">
              +{formatCurrency(stats.totalIncome)}
            </strong>
          </div>
          <div className="finance-box">
            <span>Toplam Gider</span>
            <strong className="text-danger">
              -{formatCurrency(stats.totalExpense)}
            </strong>
          </div>
          <div className="finance-box">
            <span>Net Bakiye</span>
            <strong
              className={stats.netBalance >= 0 ? "text-success" : "text-danger"}
            >
              {formatCurrency(stats.netBalance)}
            </strong>
          </div>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="empty-state">Henüz finansal kayıt bulunmuyor.</div>
        ) : (
          <div className="mini-list">
            {recentTransactions.map(tr => (
              <div className="mini-row" key={tr.id}>
                <div>
                  <div className="mini-row-title">{tr.title}</div>
                  <div className="mini-row-sub">
                    {tr.category} · {tr.date}
                  </div>
                </div>
                <strong
                  className={
                    tr.type === "income" ? "text-success" : "text-danger"
                  }
                >
                  {tr.type === "income" ? "+" : "-"}
                  {formatCurrency(tr.amount)}
                </strong>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
