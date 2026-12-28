function getInitials(name) {
  return (name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0].toUpperCase())
    .join("");
}

function getStatusBadge(status) {
  if (status === "Aktif") return "badge-success";
  if (status === "Potansiyel") return "badge-warning";
  return "badge-neutral";
}

function CustomerCard({
  customer,
  projectCount,
  noteCount,
  canDelete,
  onSelect,
  onEdit,
  onDelete
}) {
  return (
    <div className="customer-item">
      <div className="customer-avatar">{getInitials(customer.name)}</div>

      <div
        className="customer-info"
        style={{ cursor: "pointer" }}
        onClick={() => onSelect(customer)}
      >
        <div className="customer-title-row">
          <h3>{customer.name}</h3>
          <span className={`badge ${getStatusBadge(customer.status)}`}>
            {customer.status}
          </span>
        </div>
        <p className="customer-company">{customer.company}</p>
        <div className="customer-meta">
          {customer.email && <span>✉ {customer.email}</span>}
          {customer.phone && <span>📞 {customer.phone}</span>}
          <span>📁 {projectCount} proje</span>
          <span>📝 {noteCount} not</span>
        </div>
      </div>

      <div className="customer-actions">
        <button
          type="button"
          className="btn-secondary"
          onClick={() => onSelect(customer)}
        >
          Detay & Notlar
        </button>

        <button
          type="button"
          className="btn-warning"
          onClick={() => onEdit(customer)}
        >
          Düzenle
        </button>

        <button
          type="button"
          className="btn-danger"
          disabled={!canDelete}
          title={canDelete ? "Müşteriyi sil" : "Silme yetkisi yalnızca yöneticilerde"}
          onClick={() => onDelete(customer.id)}
        >
          Sil
        </button>
      </div>
    </div>
  );
}

export default CustomerCard;
