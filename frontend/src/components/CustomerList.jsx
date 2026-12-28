import { useState } from "react";
import { useBusiness } from "../context/useBusiness";
import { formatDateTime } from "../utils/format";
import CustomerCard from "./CustomerCard";
import "./CustomerList.css";

function CustomerList() {
  const {
    customers,
    customerNotes,
    projects,
    invoices,
    transactions,
    isAdmin,
    formatCurrency,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    addCustomerNote,
    deleteCustomerNote,
    requestConfirm
  } = useBusiness();

  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState("Aktif");
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("Tümü");
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [noteInput, setNoteInput] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim() || !company.trim()) {
      setError("Lütfen müşteri adı ve şirket adını eksiksiz girin.");
      return;
    }

    setError("");
    const payload = { name, company, email, phone, status };

    if (editingId !== null) {
      await updateCustomer(editingId, payload);
      setEditingId(null);
    } else {
      await addCustomer(payload);
    }

    resetForm();
  }

  function resetForm() {
    setName("");
    setCompany("");
    setEmail("");
    setPhone("");
    setStatus("Aktif");
    setEditingId(null);
    setError("");
  }

  function handleEdit(customer) {
    setName(customer.name);
    setCompany(customer.company);
    setEmail(customer.email || "");
    setPhone(customer.phone || "");
    setStatus(customer.status || "Aktif");
    setEditingId(customer.id);
    setError("");
  }

  function getCustomerProjects(customer) {
    return projects.filter(
      p =>
        p.customerId === customer.id ||
        p.customer === customer.name ||
        p.customer === customer.company ||
        p.customer === `${customer.name} - ${customer.company}`
    );
  }

  async function handleAddNote(e) {
    e.preventDefault();
    if (!selectedCustomerId || !noteInput.trim()) return;
    await addCustomerNote(selectedCustomerId, noteInput);
    setNoteInput("");
  }

  const filteredCustomers = customers.filter(customer => {
    const query = searchTerm.toLowerCase();
    const matchesQuery =
      customer.name.toLowerCase().includes(query) ||
      customer.company.toLowerCase().includes(query) ||
      (customer.email || "").toLowerCase().includes(query);
    const matchesStatus =
      statusFilter === "Tümü" || customer.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  const selectedCustomer = customers.find(c => c.id === selectedCustomerId) || null;
  const selectedProjects = selectedCustomer ? getCustomerProjects(selectedCustomer) : [];
  const selectedNotes = selectedCustomer
    ? customerNotes.filter(n => n.customerId === selectedCustomer.id)
    : [];
  const selectedInvoices = selectedCustomer
    ? invoices.filter(i => i.customerId === selectedCustomer.id)
    : [];
  const selectedProjectIds = new Set(selectedProjects.map(p => p.id));
  const selectedRevenue = transactions
    .filter(t => t.type === "income" && selectedProjectIds.has(t.projectId))
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const selectedTotalBudget = selectedProjects.reduce(
    (sum, p) => sum + Number(p.budget || 0),
    0
  );

  return (
    <div className="customer-page">
      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h3>{editingId !== null ? "Müşteriyi Düzenle" : "Yeni Müşteri Ekle"}</h3>
            <p className="panel-subtitle">
              Müşteri kartına tıklayarak tüm projelerini ve görüşme notlarını görüntüleyin.
            </p>
          </div>
        </div>

        {error && <div className="form-error">{error}</div>}

        <form className="customer-form" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Müşteri adı *"
            value={name}
            onChange={e => setName(e.target.value)}
          />

          <input
            type="text"
            placeholder="Şirket adı *"
            value={company}
            onChange={e => setCompany(e.target.value)}
          />

          <input
            type="email"
            placeholder="E-posta (opsiyonel)"
            value={email}
            onChange={e => setEmail(e.target.value)}
          />

          <input
            type="tel"
            placeholder="Telefon (opsiyonel)"
            value={phone}
            onChange={e => setPhone(e.target.value)}
          />

          <select value={status} onChange={e => setStatus(e.target.value)}>
            <option value="Aktif">Aktif</option>
            <option value="Potansiyel">Potansiyel</option>
            <option value="Pasif">Pasif</option>
          </select>

          <div className="customer-form-actions">
            <button type="submit">
              {editingId !== null ? "Müşteriyi Güncelle" : "Müşteri Ekle"}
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

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h3>Müşteri Listesi ({filteredCustomers.length})</h3>
            <p className="panel-subtitle">Toplam {customers.length} kayıtlı müşteri</p>
          </div>
        </div>

        <div className="filter-bar">
          <input
            type="text"
            placeholder="Ad, şirket veya e-posta ara..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />

          <div className="filter-tabs" role="tablist">
            {["Tümü", "Aktif", "Potansiyel", "Pasif"].map(tab => (
              <button
                key={tab}
                type="button"
                className={`filter-tab ${statusFilter === tab ? "active" : ""}`}
                onClick={() => setStatusFilter(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {filteredCustomers.length === 0 ? (
          <div className="empty-state">
            Arama kriterlerine uygun müşteri bulunamadı.
          </div>
        ) : (
          <div className="customer-items">
            {filteredCustomers.map(customer => (
              <CustomerCard
                key={customer.id}
                customer={customer}
                projectCount={getCustomerProjects(customer).length}
                noteCount={
                  customerNotes.filter(n => n.customerId === customer.id).length
                }
                canDelete={isAdmin}
                onSelect={c => setSelectedCustomerId(c.id)}
                onEdit={handleEdit}
                onDelete={id =>
                  requestConfirm(
                    "Müşteriyi Sil",
                    `${customer.name} (${customer.company}) müşterisini ve bağlı görüşme notlarını silmek istiyor musunuz?`,
                    () => deleteCustomer(id)
                  )
                }
              />
            ))}
          </div>
        )}
      </div>

      {selectedCustomer && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedCustomerId(null)}
        >
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="panel-header">
              <div>
                <h3>
                  {selectedCustomer.name} · {selectedCustomer.company}
                </h3>
                <p className="panel-subtitle">
                  {selectedCustomer.email || "E-posta yok"} ·{" "}
                  {selectedCustomer.phone || "Telefon yok"}
                </p>
              </div>
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => setSelectedCustomerId(null)}
              >
                Kapat ✕
              </button>
            </div>

            <div className="finance-strip">
              <div className="finance-box">
                <span>Bağlı Projeler</span>
                <strong>{selectedProjects.length} Proje</strong>
              </div>
              <div className="finance-box">
                <span>Toplam Proje Bütçesi</span>
                <strong>{formatCurrency(selectedTotalBudget)}</strong>
              </div>
              <div className="finance-box">
                <span>Tahsil Edilen Ciro</span>
                <strong className="text-success">
                  {formatCurrency(selectedRevenue)}
                </strong>
              </div>
            </div>

            <div className="customer-detail-section">
              <h4>Projeler ({selectedProjects.length})</h4>
              {selectedProjects.length === 0 ? (
                <p className="panel-subtitle">Bu müşteriye bağlı proje yok.</p>
              ) : (
                <div className="mini-list">
                  {selectedProjects.map(p => (
                    <div className="mini-row" key={p.id}>
                      <div>
                        <div className="mini-row-title">{p.name}</div>
                        <div className="mini-row-sub">
                          Bütçe: {formatCurrency(p.budget)}
                          {p.deadline ? ` · Teslim: ${p.deadline}` : ""}
                        </div>
                      </div>
                      <span className="badge badge-info">{p.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {selectedInvoices.length > 0 && (
              <div className="customer-detail-section">
                <h4>Faturalar & Teklifler ({selectedInvoices.length})</h4>
                <div className="mini-list">
                  {selectedInvoices.map(inv => (
                    <div className="mini-row" key={inv.id}>
                      <div>
                        <div className="mini-row-title">{inv.invoiceNumber}</div>
                        <div className="mini-row-sub">
                          {inv.issueDate} · {formatCurrency(inv.total)}
                        </div>
                      </div>
                      <span className="badge badge-neutral">{inv.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="customer-detail-section">
              <h4>Görüşme & Aktivite Notları ({selectedNotes.length})</h4>
              <form className="note-form" onSubmit={handleAddNote}>
                <textarea
                  rows={2}
                  placeholder="Yeni görüşme notu, toplantı özeti veya aksiyon ekle..."
                  value={noteInput}
                  onChange={e => setNoteInput(e.target.value)}
                />
                <button type="submit">Not Ekle</button>
              </form>

              {selectedNotes.length === 0 ? (
                <p className="panel-subtitle">Henüz görüşme notu eklenmemiş.</p>
              ) : (
                <div className="mini-list" style={{ marginTop: 12 }}>
                  {selectedNotes.map(note => (
                    <div className="mini-row" key={note.id}>
                      <div>
                        <div className="mini-row-title">{note.content}</div>
                        <div className="mini-row-sub">
                          {note.author} · {formatDateTime(note.createdAt)}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-danger btn-sm"
                        onClick={() => deleteCustomerNote(note.id)}
                      >
                        Sil
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CustomerList;
