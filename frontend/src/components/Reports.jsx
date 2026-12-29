import { useMemo, useRef, useState } from "react";
import { useBusiness } from "../context/useBusiness";
import "./Reports.css";

function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function toCsv(headers, rows) {
  const escape = val => {
    const str = String(val ?? "");
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [
    headers.map(escape).join(","),
    ...rows.map(row => row.map(escape).join(","))
  ];
  return `\uFEFF${lines.join("\n")}`;
}

function getLastSixMonths() {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("tr-TR", {
      month: "short",
      year: "2-digit"
    });
    months.push({ key, label });
  }
  return months;
}

function Reports() {
  const {
    settings,
    customers,
    customerNotes,
    projects,
    tasks,
    transactions,
    recurringExpenses,
    invoices,
    creators,
    campaigns,
    stats,
    isAdmin,
    formatCurrency,
    importAllData
  } = useBusiness();

  const [importMessage, setImportMessage] = useState("");
  const fileInputRef = useRef(null);

  // 6-Month Cashflow Trend
  const monthlySeries = useMemo(() => {
    const months = getLastSixMonths();
    return months.map(m => {
      const monthTx = transactions.filter(t => (t.date || "").startsWith(m.key));
      const income = monthTx
        .filter(t => t.type === "income")
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      const expense = monthTx
        .filter(t => t.type === "expense")
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      return {
        ...m,
        income,
        expense,
        net: income - expense
      };
    });
  }, [transactions]);

  const maxMonthlyVal = Math.max(
    1,
    ...monthlySeries.flatMap(m => [m.income, m.expense, Math.abs(m.net)])
  );

  // Project Profitability Analysis
  const projectProfitability = useMemo(() => {
    return projects.map(project => {
      const linkedTx = transactions.filter(t => t.projectId === project.id);
      const collected = linkedTx
        .filter(t => t.type === "income")
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      const costs = linkedTx
        .filter(t => t.type === "expense")
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      const netProfit = collected - costs;
      const margin = collected > 0 ? Math.round((netProfit / collected) * 100) : 0;
      const collectionRate =
        Number(project.budget) > 0
          ? Math.min(100, Math.round((collected / Number(project.budget)) * 100))
          : 0;

      return {
        ...project,
        collected,
        costs,
        netProfit,
        margin,
        collectionRate
      };
    });
  }, [projects, transactions]);

  // Project status distribution
  const projectStatuses = ["Planlama", "Devam Ediyor", "Tamamlandı"].map(
    status => {
      const items = projects.filter(p => p.status === status);
      const budget = items.reduce((sum, p) => sum + Number(p.budget || 0), 0);
      return {
        status,
        count: items.length,
        budget,
        percent:
          projects.length > 0
            ? Math.round((items.length / projects.length) * 100)
            : 0
      };
    }
  );

  // Category breakdown
  function groupByCategory(type) {
    const map = new Map();
    transactions
      .filter(t => t.type === type)
      .forEach(t => {
        const key = t.category || "Genel";
        map.set(key, (map.get(key) || 0) + Number(t.amount || 0));
      });
    const total = Array.from(map.values()).reduce((s, v) => s + v, 0);
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([category, amount]) => ({
        category,
        amount,
        percent: total > 0 ? Math.round((amount / total) * 100) : 0
      }));
  }

  const incomeByCategory = groupByCategory("income");
  const expenseByCategory = groupByCategory("expense");

  function exportFinanceCsv() {
    const csv = toCsv(
      ["Tarih", "Başlık", "Tür", "Kategori", "Tutar"],
      transactions.map(t => [
        t.date,
        t.title,
        t.type === "income" ? "Gelir" : "Gider",
        t.category,
        t.amount
      ])
    );
    downloadFile(csv, "bizmanager-gelir-gider.csv", "text/csv;charset=utf-8");
  }

  function exportProjectsCsv() {
    const csv = toCsv(
      ["Proje Adı", "Müşteri", "Bütçe", "Tahsilat", "Gider", "Net Kâr", "Durum"],
      projectProfitability.map(p => [
        p.name,
        p.customer,
        p.budget,
        p.collected,
        p.costs,
        p.netProfit,
        p.status
      ])
    );
    downloadFile(csv, "bizmanager-proje-karlilik.csv", "text/csv;charset=utf-8");
  }

  function exportCampaignsCsv() {
    const csv = toCsv(
      ["Kampanya", "Marka", "Creator", "Bütçe", "Komisyon (%)", "Erişim", "Tıklama", "Dönüşüm", "Durum"],
      campaigns.map(c => [
        c.name,
        c.brandName,
        c.creatorName,
        c.budget,
        c.commissionRate,
        c.views,
        c.clicks,
        c.conversions,
        c.status
      ])
    );
    downloadFile(csv, "bizmanager-kampanyalar.csv", "text/csv;charset=utf-8");
  }

  function exportJsonBackup() {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings,
      customers,
      customerNotes,
      projects,
      tasks,
      transactions,
      recurringExpenses,
      invoices,
      creators,
      campaigns
    };
    downloadFile(
      JSON.stringify(payload, null, 2),
      "bizmanager-tam-yedek.json",
      "application/json;charset=utf-8"
    );
  }

  async function handleJsonImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (
        !Array.isArray(parsed.customers) &&
        !Array.isArray(parsed.projects) &&
        !Array.isArray(parsed.tasks) &&
        !Array.isArray(parsed.transactions)
      ) {
        setImportMessage("Geçersiz yedek dosyası formatı.");
        return;
      }
      await importAllData(parsed);
      setImportMessage("Tüm yedek verileri başarıyla geri yüklendi.");
    } catch {
      setImportMessage("Dosya okunamadı. Lütfen geçerli bir JSON dosyası seçin.");
    } finally {
      e.target.value = "";
    }
  }

  // SVG dimensions
  const chartW = 680;
  const chartH = 240;
  const padL = 42;
  const padB = 34;
  const padT = 18;
  const plotW = chartW - padL - 20;
  const plotH = chartH - padT - padB;
  const slotW = plotW / monthlySeries.length;

  const netLinePoints = monthlySeries
    .map((m, idx) => {
      const x = padL + idx * slotW + slotW / 2;
      const ratio = Math.max(0, m.net) / maxMonthlyVal;
      const y = padT + plotH - ratio * plotH;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div className="reports-page">
      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h3>Veri Dışa Aktarma ve Tam Yedekleme</h3>
            <p className="panel-subtitle">
              Excel uyumlu CSV raporları indirin veya tüm veritabanını JSON olarak yedekleyin.
            </p>
          </div>
          <div className="export-actions">
            <button type="button" onClick={exportFinanceCsv}>
              Gelir-Gider CSV
            </button>
            <button type="button" onClick={exportProjectsCsv}>
              Proje Kârlılık CSV
            </button>
            <button type="button" onClick={exportCampaignsCsv}>
              Kampanyalar CSV
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={exportJsonBackup}
            >
              JSON Yedek Al
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={!isAdmin}
              title={isAdmin ? "JSON yedeği geri yükle" : "Yalnızca yöneticiler yedek yükleyebilir"}
              onClick={() => fileInputRef.current?.click()}
            >
              Yedek Yükle
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              style={{ display: "none" }}
              onChange={handleJsonImport}
            />
          </div>
        </div>
        {importMessage && <div className="import-banner">{importMessage}</div>}
      </div>

      {/* Aylık Gelir-Gider Trend Grafiği (SVG) */}
      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h3>Aylık Gelir-Gider ve Net Kâr Trendi (Son 6 Ay)</h3>
            <p className="panel-subtitle">
              Yeşil: Gelir · Kırmızı: Gider · Mor Çizgi: Net Kâr
            </p>
          </div>
          <strong
            className={stats.netBalance >= 0 ? "text-success" : "text-danger"}
          >
            Toplam Net: {formatCurrency(stats.netBalance)}
          </strong>
        </div>

        <div className="svg-chart-wrap">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="trend-svg"
            role="img"
            aria-label="Son 6 ay gelir gider trend grafiği"
          >
            {[0, 0.25, 0.5, 0.75, 1].map(tick => {
              const y = padT + plotH - tick * plotH;
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    x2={chartW - 12}
                    y1={y}
                    y2={y}
                    stroke="var(--border-color)"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 6}
                    y={y + 4}
                    textAnchor="end"
                    fill="var(--text-muted)"
                    fontSize="11.5"
                  >
                    {Math.round((maxMonthlyVal * tick) / 1000)}B
                  </text>
                </g>
              );
            })}

            {monthlySeries.map((m, idx) => {
              const cx = padL + idx * slotW + slotW / 2;
              const incH = (m.income / maxMonthlyVal) * plotH;
              const expH = (m.expense / maxMonthlyVal) * plotH;
              const barW = Math.min(22, slotW * 0.26);

              return (
                <g key={m.key}>
                  <rect
                    x={cx - barW - 2}
                    y={padT + plotH - incH}
                    width={barW}
                    height={incH}
                    rx="4"
                    fill="var(--success)"
                    opacity="0.88"
                  >
                    <title>{`${m.label} Gelir: ${formatCurrency(m.income)}`}</title>
                  </rect>
                  <rect
                    x={cx + 2}
                    y={padT + plotH - expH}
                    width={barW}
                    height={expH}
                    rx="4"
                    fill="var(--danger)"
                    opacity="0.85"
                  >
                    <title>{`${m.label} Gider: ${formatCurrency(m.expense)}`}</title>
                  </rect>
                  <text
                    x={cx}
                    y={chartH - 10}
                    textAnchor="middle"
                    fill="var(--text-secondary)"
                    fontSize="12"
                  >
                    {m.label}
                  </text>
                </g>
              );
            })}

            <polyline
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.5"
              points={netLinePoints}
            />

            {monthlySeries.map((m, idx) => {
              const x = padL + idx * slotW + slotW / 2;
              const ratio = Math.max(0, m.net) / maxMonthlyVal;
              const y = padT + plotH - ratio * plotH;
              return (
                <circle
                  key={`pt-${m.key}`}
                  cx={x}
                  cy={y}
                  r="4.5"
                  fill="var(--accent)"
                  stroke="var(--bg-surface)"
                  strokeWidth="2"
                >
                  <title>{`${m.label} Net: ${formatCurrency(m.net)}`}</title>
                </circle>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Proje Kârlılık Analizi */}
      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h3>Proje Kârlılık Analizi</h3>
            <p className="panel-subtitle">
              Her projenin bütçesi, tahsil edilen geliri, bağlı giderleri ve gerçek kâr marjı
            </p>
          </div>
        </div>

        {projectProfitability.length === 0 ? (
          <div className="empty-state">Henüz proje bulunmuyor.</div>
        ) : (
          <div className="table-wrap">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Proje</th>
                  <th>Müşteri</th>
                  <th>Planlanan Bütçe</th>
                  <th>Tahsil Edilen</th>
                  <th>Bağlı Gider</th>
                  <th>Net Kâr</th>
                  <th>Kâr Marjı</th>
                </tr>
              </thead>
              <tbody>
                {projectProfitability.map(p => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.name}</strong>
                      <div className="mini-row-sub">
                        Tahsilat oranı: %{p.collectionRate}
                      </div>
                    </td>
                    <td>{p.customer}</td>
                    <td>{formatCurrency(p.budget)}</td>
                    <td className="text-success">{formatCurrency(p.collected)}</td>
                    <td className="text-danger">{formatCurrency(p.costs)}</td>
                    <td
                      className={p.netProfit >= 0 ? "text-success" : "text-danger"}
                      style={{ fontWeight: 600 }}
                    >
                      {formatCurrency(p.netProfit)}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          p.margin >= 40
                            ? "badge-success"
                            : p.margin > 0
                              ? "badge-info"
                              : "badge-danger"
                        }`}
                      >
                        %{p.margin}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="reports-grid">
        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h3>Kategori Bazlı Gelir & Gider Dağılımı</h3>
            </div>
          </div>

          <div className="category-split" style={{ marginTop: 0, paddingTop: 0, borderTop: "none" }}>
            <div>
              <h4>Gelir Kategorileri</h4>
              {incomeByCategory.length === 0 ? (
                <p className="muted-note">Kayıt yok.</p>
              ) : (
                incomeByCategory.map(item => (
                  <div className="cat-row" key={item.category}>
                    <span>
                      {item.category} (%{item.percent})
                    </span>
                    <strong className="text-success">
                      {formatCurrency(item.amount)}
                    </strong>
                  </div>
                ))
              )}
            </div>

            <div>
              <h4>Gider Kategorileri</h4>
              {expenseByCategory.length === 0 ? (
                <p className="muted-note">Kayıt yok.</p>
              ) : (
                expenseByCategory.map(item => (
                  <div className="cat-row" key={item.category}>
                    <span>
                      {item.category} (%{item.percent})
                    </span>
                    <strong className="text-danger">
                      {formatCurrency(item.amount)}
                    </strong>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h3>Proje Durum Dağılımı</h3>
              <p className="panel-subtitle">
                Toplam bütçe: {formatCurrency(stats.totalProjectBudget)}
              </p>
            </div>
          </div>

          <div className="bar-chart">
            {projectStatuses.map(item => (
              <div className="bar-row" key={item.status}>
                <div className="bar-label">
                  <span>
                    {item.status} ({item.count} proje · %{item.percent})
                  </span>
                  <strong>{formatCurrency(item.budget)}</strong>
                </div>
                <div className="bar-track">
                  <div
                    className={`bar-fill ${
                      item.status === "Tamamlandı"
                        ? "fill-success"
                        : item.status === "Devam Ediyor"
                          ? "fill-info"
                          : "fill-warning"
                    }`}
                    style={{ width: `${item.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Reports;
