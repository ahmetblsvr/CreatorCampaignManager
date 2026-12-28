import { useState } from "react";
import { useBusiness } from "../context/useBusiness";
import StatCard from "./StatCard";
import "./IncomeExpense.css";

const INCOME_CATEGORIES = [
  "Proje Ödemesi",
  "Ajans Komisyonu",
  "Danışmanlık",
  "Bakım & Destek",
  "Lisans Geliri",
  "Diğer Gelir"
];

const EXPENSE_CATEGORIES = [
  "Ofis",
  "Yazılım & Altyapı",
  "Pazarlama",
  "Personel",
  "Vergi & Muhasebe",
  "Diğer Gider"
];

function IncomeExpense() {
  const {
    transactions,
    recurringExpenses,
    projects,
    stats,
    isAdmin,
    formatCurrency,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addRecurringExpense,
    toggleRecurringExpense,
    deleteRecurringExpense,
    applyRecurringExpense
  } = useBusiness();

  const [title, setTitle] = useState("");
  const [type, setType] = useState("income");
  const [category, setCategory] = useState(INCOME_CATEGORIES[0]);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [projectId, setProjectId] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [error, setError] = useState("");

  // Recurring form state
  const [recTitle, setRecTitle] = useState("");
  const [recCategory, setRecCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [recAmount, setRecAmount] = useState("");
  const [recDay, setRecDay] = useState("1");
  const [recBanner, setRecBanner] = useState("");
  const [currentMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const categories = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  function handleTypeChange(nextType) {
    setType(nextType);
    const nextList =
      nextType === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!nextList.includes(category)) {
      setCategory(nextList[0]);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim() || !amount || Number(amount) <= 0) {
      setError("İşlem başlığı ve 0'dan büyük tutar zorunludur.");
      return;
    }

    setError("");
    const payload = {
      title,
      type,
      category,
      amount: Number(amount),
      date,
      projectId: projectId ? Number(projectId) : null
    };

    if (editingId !== null) {
      await updateTransaction(editingId, payload);
      setEditingId(null);
    } else {
      await addTransaction(payload);
    }

    resetForm();
  }

  function resetForm() {
    setTitle("");
    setType("income");
    setCategory(INCOME_CATEGORIES[0]);
    setAmount("");
    setDate(new Date().toISOString().slice(0, 10));
    setProjectId("");
    setEditingId(null);
    setError("");
  }

  function handleEdit(tr) {
    setTitle(tr.title);
    setType(tr.type);
    setCategory(tr.category);
    setAmount(String(tr.amount));
    setDate(tr.date || new Date().toISOString().slice(0, 10));
    setProjectId(tr.projectId ? String(tr.projectId) : "");
    setEditingId(tr.id);
    setError("");
  }

  async function handleAddRecurring(e) {
    e.preventDefault();
    if (!recTitle.trim() || !recAmount || Number(recAmount) <= 0) return;
    await addRecurringExpense({
      title: recTitle,
      category: recCategory,
      amount: Number(recAmount),
      dayOfMonth: Number(recDay || 1)
    });
    setRecTitle("");
    setRecAmount("");
    setRecDay("1");
  }

  async function handleApplyOne(item) {
    const applied = await applyRecurringExpense(item);
    if (applied) {
      setRecBanner(`"${item.title}" ${currentMonth} ayı giderlerine işlendi.`);
      setTimeout(() => setRecBanner(""), 3000);
    }
  }

  async function handleApplyAllDue() {
    let count = 0;
    for (const item of recurringExpenses) {
      if (item.active && item.lastAppliedMonth !== currentMonth) {
        const applied = await applyRecurringExpense(item);
        if (applied) count += 1;
      }
    }
    setRecBanner(
      count > 0
        ? `${count} sabit gider ${currentMonth} ayına işlendi.`
        : `${currentMonth} ayı için bekleyen aktif sabit gider kalmadı.`
    );
    setTimeout(() => setRecBanner(""), 3500);
  }

  function getProjectName(id) {
    if (!id) return null;
    const found = projects.find(p => p.id === id);
    return found ? found.name : null;
  }

  const filteredTransactions = [...transactions]
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
    .filter(tr => {
      const query = searchTerm.toLowerCase();
      const matchesQuery =
        tr.title.toLowerCase().includes(query) ||
        (tr.category || "").toLowerCase().includes(query);
      const matchesType = typeFilter === "all" || tr.type === typeFilter;
      return matchesQuery && matchesType;
    });

  const profitMargin =
    stats.totalIncome > 0
      ? Math.round((stats.netBalance / stats.totalIncome) * 100)
      : 0;

  const monthlyRecurringTotal = recurringExpenses
    .filter(r => r.active)
    .reduce((sum, r) => sum + Number(r.amount || 0), 0);

  return (
    <div className="finance-page">
      <div className="stats-grid finance-stats-grid">
        <StatCard
          title="Toplam Gelir"
          value={formatCurrency(stats.totalIncome)}
          description="Tüm gelir kalemleri"
          accent="success"
        />
        <StatCard
          title="Toplam Gider"
          value={formatCurrency(stats.totalExpense)}
          description={`Aylık sabit gider: ${formatCurrency(monthlyRecurringTotal)}`}
          accent="danger"
        />
        <StatCard
          title="Net Bakiye"
          value={formatCurrency(stats.netBalance)}
          description={`Kâr marjı: %${profitMargin}`}
          accent={stats.netBalance >= 0 ? "info" : "danger"}
        />
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h3>
              {editingId !== null
                ? "Finansal Kaydı Düzenle"
                : "Yeni Gelir / Gider Kaydı"}
            </h3>
            <p className="panel-subtitle">
              Gelir veya gider hareketlerini proje ve kategori ile ilişkilendirin.
            </p>
          </div>
        </div>

        {error && <div className="form-error">{error}</div>}

        <form className="finance-form" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Açıklama / Başlık *"
            value={title}
            onChange={e => setTitle(e.target.value)}
          />

          <select
            value={type}
            onChange={e => handleTypeChange(e.target.value)}
          >
            <option value="income">Gelir (+)</option>
            <option value="expense">Gider (-)</option>
          </select>

          <select
            value={category}
            onChange={e => setCategory(e.target.value)}
          >
            {categories.map(cat => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <input
            type="number"
            min="1"
            placeholder="Tutar *"
            value={amount}
            onChange={e => setAmount(e.target.value)}
          />

          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            aria-label="İşlem tarihi"
          />

          <select
            value={projectId}
            onChange={e => setProjectId(e.target.value)}
          >
            <option value="">İlgili proje (opsiyonel)</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <div className="finance-form-actions">
            <button
              type="submit"
              className={type === "income" ? "btn-success" : "btn-danger"}
            >
              {editingId !== null
                ? "Kaydı Güncelle"
                : type === "income"
                  ? "Gelir Ekle"
                  : "Gider Ekle"}
            </button>
            {editingId !== null && (
              <button
                type="button"
                className="btn-secondary"
                onClick={resetForm}
              >
                İptal
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Tekrarlayan Giderler / Abonelikler */}
      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h3>🔁 Tekrarlayan Giderler & Abonelikler ({recurringExpenses.length})</h3>
            <p className="panel-subtitle">
              Kira, sunucu, yazılım lisansları gibi sabit giderleri tek tıkla {currentMonth} ayına işleyin.
            </p>
          </div>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={handleApplyAllDue}
          >
            Bekleyenleri Bu Aya İşle ({currentMonth})
          </button>
        </div>

        {recBanner && <div className="form-success">{recBanner}</div>}

        <form className="recurring-form" onSubmit={handleAddRecurring}>
          <input
            type="text"
            placeholder="Sabit gider adı (örn: AWS Sunucu)"
            value={recTitle}
            onChange={e => setRecTitle(e.target.value)}
          />
          <select
            value={recCategory}
            onChange={e => setRecCategory(e.target.value)}
          >
            {EXPENSE_CATEGORIES.map(cat => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            placeholder="Aylık tutar"
            value={recAmount}
            onChange={e => setRecAmount(e.target.value)}
          />
          <input
            type="number"
            min="1"
            max="28"
            placeholder="Ödeme günü (1-28)"
            value={recDay}
            onChange={e => setRecDay(e.target.value)}
          />
          <button type="submit">Sabit Gider Ekle</button>
        </form>

        {recurringExpenses.length === 0 ? (
          <div className="empty-state">Henüz sabit gider tanımlanmadı.</div>
        ) : (
          <div className="finance-items">
            {recurringExpenses.map(item => {
              const appliedThisMonth = item.lastAppliedMonth === currentMonth;
              return (
                <div className="finance-item" key={item.id}>
                  <div className="finance-item-info">
                    <div className="finance-title-row">
                      <h4>{item.title}</h4>
                      <span className="badge badge-neutral">{item.category}</span>
                      <span
                        className={`badge ${
                          item.active ? "badge-info" : "badge-neutral"
                        }`}
                      >
                        {item.active ? `Her ayın ${item.dayOfMonth}. günü` : "Duraklatıldı"}
                      </span>
                      {appliedThisMonth && (
                        <span className="badge badge-success">
                          {currentMonth} İşlendi ✓
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="finance-item-right">
                    <strong className="finance-amount text-danger">
                      -{formatCurrency(item.amount)}/ay
                    </strong>
                    <div className="finance-actions">
                      <button
                        type="button"
                        className="btn-success btn-sm"
                        disabled={!item.active || appliedThisMonth}
                        onClick={() => handleApplyOne(item)}
                      >
                        {appliedThisMonth ? "İşlendi" : "Bu Aya İşle"}
                      </button>
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => toggleRecurringExpense(item.id)}
                      >
                        {item.active ? "Duraklat" : "Aktifleştir"}
                      </button>
                      <button
                        type="button"
                        className="btn-danger btn-sm"
                        disabled={!isAdmin}
                        onClick={() => deleteRecurringExpense(item.id)}
                      >
                        Sil
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h3>Hesap Hareketleri ({filteredTransactions.length})</h3>
            <p className="panel-subtitle">
              Tarihe göre en yeni hareketler üstte listelenir.
            </p>
          </div>
        </div>

        <div className="filter-bar">
          <input
            type="text"
            placeholder="İşlem başlığı veya kategori ara..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />

          <div className="filter-tabs" role="tablist">
            {[
              { id: "all", label: "Tümü" },
              { id: "income", label: "Gelirler" },
              { id: "expense", label: "Giderler" }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                className={`filter-tab ${typeFilter === tab.id ? "active" : ""}`}
                onClick={() => setTypeFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="empty-state">
            Filtreye uygun gelir veya gider kaydı bulunamadı.
          </div>
        ) : (
          <div className="finance-items">
            {filteredTransactions.map(tr => {
              const linkedProject = getProjectName(tr.projectId);
              const isIncome = tr.type === "income";

              return (
                <div className="finance-item" key={tr.id}>
                  <div className="finance-item-info">
                    <div className="finance-title-row">
                      <h4>{tr.title}</h4>
                      <span
                        className={`badge ${isIncome ? "badge-success" : "badge-danger"}`}
                      >
                        {isIncome ? "Gelir" : "Gider"}
                      </span>
                      <span className="badge badge-neutral">{tr.category}</span>
                    </div>
                    <div className="finance-meta">
                      <span>📅 {tr.date}</span>
                      {linkedProject && <span>📁 {linkedProject}</span>}
                    </div>
                  </div>

                  <div className="finance-item-right">
                    <strong
                      className={`finance-amount ${isIncome ? "text-success" : "text-danger"}`}
                    >
                      {isIncome ? "+" : "-"}
                      {formatCurrency(tr.amount)}
                    </strong>

                    <div className="finance-actions">
                      <button
                        type="button"
                        className="btn-warning btn-sm"
                        onClick={() => handleEdit(tr)}
                      >
                        Düzenle
                      </button>
                      <button
                        type="button"
                        className="btn-danger btn-sm"
                        disabled={!isAdmin}
                        onClick={() => deleteTransaction(tr.id)}
                      >
                        Sil
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default IncomeExpense;
