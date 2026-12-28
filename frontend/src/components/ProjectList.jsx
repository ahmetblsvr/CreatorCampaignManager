import { useState } from "react";
import { useBusiness } from "../context/useBusiness";
import "./ProjectList.css";

function getStatusBadge(status) {
  if (status === "Tamamlandı") return "badge-success";
  if (status === "Devam Ediyor") return "badge-info";
  return "badge-warning";
}

function ProjectList() {
  const {
    projects,
    customers,
    tasks,
    isAdmin,
    formatCurrency,
    addProject,
    updateProject,
    deleteProject,
    requestConfirm
  } = useBusiness();

  const [name, setName] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [budget, setBudget] = useState("");
  const [status, setStatus] = useState("Planlama");
  const [deadline, setDeadline] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("Tümü");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    const matchedCustomer = customers.find(
      c => String(c.id) === String(selectedCustomerId)
    );

    if (!name.trim() || !matchedCustomer || !budget || Number(budget) <= 0) {
      setError("Proje adı, müşteri seçimi ve 0'dan büyük bütçe zorunludur.");
      return;
    }

    setError("");
    const payload = {
      name,
      customerId: matchedCustomer.id,
      customer: `${matchedCustomer.name} - ${matchedCustomer.company}`,
      budget: Number(budget),
      status,
      deadline
    };

    if (editingId !== null) {
      await updateProject(editingId, payload);
      setEditingId(null);
    } else {
      await addProject(payload);
    }

    resetForm();
  }

  function resetForm() {
    setName("");
    setSelectedCustomerId("");
    setBudget("");
    setStatus("Planlama");
    setDeadline("");
    setEditingId(null);
    setError("");
  }

  function handleEdit(project) {
    setName(project.name);
    const matched = customers.find(
      c =>
        c.id === project.customerId ||
        `${c.name} - ${c.company}` === project.customer ||
        c.name === project.customer ||
        c.company === project.customer
    );
    setSelectedCustomerId(matched ? String(matched.id) : "");
    setBudget(String(project.budget));
    setStatus(project.status);
    setDeadline(project.deadline || "");
    setEditingId(project.id);
    setError("");
  }

  async function handleQuickStatus(project, nextStatus) {
    await updateProject(project.id, {
      ...project,
      status: nextStatus
    });
  }

  const filteredProjects = projects.filter(project => {
    const query = searchTerm.toLowerCase();
    const matchesQuery =
      project.name.toLowerCase().includes(query) ||
      (project.customer || "").toLowerCase().includes(query);
    const matchesStatus =
      statusFilter === "Tümü" || project.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  const filteredBudget = filteredProjects.reduce(
    (sum, p) => sum + Number(p.budget || 0),
    0
  );

  return (
    <div className="project-page">
      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h3>{editingId !== null ? "Projeyi Düzenle" : "Yeni Proje Oluştur"}</h3>
            <p className="panel-subtitle">
              Kayıtlı müşterilerle ilişkili proje ve bütçe tanımlayın.
            </p>
          </div>
        </div>

        {error && <div className="form-error">{error}</div>}

        <form className="project-form" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Proje adı *"
            value={name}
            onChange={e => setName(e.target.value)}
          />

          <select
            value={selectedCustomerId}
            onChange={e => setSelectedCustomerId(e.target.value)}
          >
            <option value="">Müşteri seçin *</option>
            {customers.map(customerItem => (
              <option key={customerItem.id} value={customerItem.id}>
                {customerItem.name} - {customerItem.company}
              </option>
            ))}
          </select>

          <input
            type="number"
            min="1"
            placeholder="Bütçe (TL) *"
            value={budget}
            onChange={e => setBudget(e.target.value)}
          />

          <select value={status} onChange={e => setStatus(e.target.value)}>
            <option value="Planlama">Planlama</option>
            <option value="Devam Ediyor">Devam Ediyor</option>
            <option value="Tamamlandı">Tamamlandı</option>
          </select>

          <input
            type="date"
            value={deadline}
            onChange={e => setDeadline(e.target.value)}
            aria-label="Teslim tarihi"
          />

          <div className="project-form-actions">
            <button type="submit">
              {editingId !== null ? "Projeyi Güncelle" : "Proje Ekle"}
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
            <h3>Proje Portföyü ({filteredProjects.length})</h3>
            <p className="panel-subtitle">
              Listelenen toplam bütçe:{" "}
              <strong>{formatCurrency(filteredBudget)}</strong>
            </p>
          </div>
        </div>

        <div className="filter-bar">
          <input
            type="text"
            placeholder="Proje veya müşteri ara..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />

          <div className="filter-tabs" role="tablist">
            {["Tümü", "Planlama", "Devam Ediyor", "Tamamlandı"].map(tab => (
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

        {filteredProjects.length === 0 ? (
          <div className="empty-state">
            Seçilen filtrelere uygun proje bulunamadı.
          </div>
        ) : (
          <div className="project-items">
            {filteredProjects.map(project => {
              const linkedTasks = tasks.filter(t => t.projectId === project.id);
              const doneLinked = linkedTasks.filter(t => t.completed).length;

              return (
                <div className="project-item" key={project.id}>
                  <div className="project-info">
                    <div className="project-title-row">
                      <h3>{project.name}</h3>
                      <span className={`badge ${getStatusBadge(project.status)}`}>
                        {project.status}
                      </span>
                    </div>

                    <div className="project-meta">
                      <span>👤 {project.customer}</span>
                      <span>💰 {formatCurrency(project.budget)}</span>
                      {project.deadline && <span>📅 Teslim: {project.deadline}</span>}
                      {linkedTasks.length > 0 && (
                        <span>
                          ✅ Görevler: {doneLinked}/{linkedTasks.length}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="project-actions">
                    <select
                      className="quick-status-select"
                      value={project.status}
                      onChange={e => handleQuickStatus(project, e.target.value)}
                      aria-label={`${project.name} durumu`}
                    >
                      <option value="Planlama">Planlama</option>
                      <option value="Devam Ediyor">Devam Ediyor</option>
                      <option value="Tamamlandı">Tamamlandı</option>
                    </select>

                    <button
                      type="button"
                      className="btn-warning"
                      onClick={() => handleEdit(project)}
                    >
                      Düzenle
                    </button>

                    <button
                      type="button"
                      className="btn-danger"
                      disabled={!isAdmin}
                      title={
                        isAdmin
                          ? "Projeyi sil"
                          : "Silme yetkisi yalnızca yöneticilerde"
                      }
                      onClick={() =>
                        requestConfirm(
                          "Projeyi Sil",
                          `"${project.name}" projesini silmek istediğinize emin misiniz?`,
                          () => deleteProject(project.id)
                        )
                      }
                    >
                      Sil
                    </button>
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

export default ProjectList;
