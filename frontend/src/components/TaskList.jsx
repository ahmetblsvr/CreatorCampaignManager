import { useState } from "react";
import { useBusiness } from "../context/useBusiness";
import "./TaskList.css";

const KANBAN_COLUMNS = [
  { id: "todo", title: "Yapılacak", badge: "badge-warning" },
  { id: "in_progress", title: "Devam Ediyor", badge: "badge-info" },
  { id: "done", title: "Tamamlandı", badge: "badge-success" }
];

function getPriorityBadge(priority) {
  if (priority === "Yüksek") return "badge-danger";
  if (priority === "Düşük") return "badge-neutral";
  return "badge-warning";
}

function TaskList() {
  const {
    tasks,
    projects,
    stats,
    isAdmin,
    addTask,
    updateTask,
    toggleTask,
    moveTaskStatus,
    deleteTask
  } = useBusiness();

  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("Orta");
  const [status, setStatus] = useState("todo");
  const [projectId, setProjectId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("Tümü");
  const [viewMode, setViewMode] = useState("kanban");
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Lütfen görev başlığını girin.");
      return;
    }

    setError("");
    const payload = {
      title,
      priority,
      status,
      completed: status === "done",
      projectId: projectId ? Number(projectId) : null,
      dueDate
    };

    if (editingId !== null) {
      await updateTask(editingId, payload);
      setEditingId(null);
    } else {
      await addTask(payload);
    }

    resetForm();
  }

  function resetForm() {
    setTitle("");
    setPriority("Orta");
    setStatus("todo");
    setProjectId("");
    setDueDate("");
    setEditingId(null);
    setError("");
  }

  function handleEdit(task) {
    setTitle(task.title);
    setPriority(task.priority || "Orta");
    setStatus(task.status || (task.completed ? "done" : "todo"));
    setProjectId(task.projectId ? String(task.projectId) : "");
    setDueDate(task.dueDate || "");
    setEditingId(task.id);
    setError("");
  }

  function getProjectName(id) {
    if (!id) return null;
    const found = projects.find(p => p.id === id);
    return found ? found.name : null;
  }

  async function handleDrop(columnId) {
    if (draggingId !== null) {
      await moveTaskStatus(draggingId, columnId);
    }
    setDraggingId(null);
    setDragOverCol(null);
  }

  const completionPercent =
    stats.totalTasks > 0
      ? Math.round((stats.completedTasks / stats.totalTasks) * 100)
      : 0;

  const filteredTasks = tasks.filter(task => {
    const query = searchTerm.toLowerCase();
    const projectName = (getProjectName(task.projectId) || "").toLowerCase();
    const matchesQuery =
      task.title.toLowerCase().includes(query) || projectName.includes(query);

    if (viewMode === "kanban") return matchesQuery;
    if (statusFilter === "Bekleyen") return matchesQuery && !task.completed;
    if (statusFilter === "Tamamlanan") return matchesQuery && task.completed;
    return matchesQuery;
  });

  return (
    <div className="task-page">
      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h3>{editingId !== null ? "Görevi Düzenle" : "Yeni Görev Ekle"}</h3>
            <p className="panel-subtitle">
              Görevleri Kanban panosunda sürükleyip bırakarak durumunu değiştirebilirsiniz.
            </p>
          </div>
          <div className="task-progress-summary">
            {stats.completedTasks} / {stats.totalTasks} tamamlandı (%{completionPercent})
          </div>
        </div>

        <div className="progress-track" style={{ marginBottom: 16 }}>
          <div
            className="progress-fill"
            style={{ width: `${completionPercent}%` }}
          />
        </div>

        {error && <div className="form-error">{error}</div>}

        <form className="task-form" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Yeni görev başlığı *"
            value={title}
            onChange={e => setTitle(e.target.value)}
          />

          <select value={priority} onChange={e => setPriority(e.target.value)}>
            <option value="Yüksek">Yüksek Öncelik</option>
            <option value="Orta">Orta Öncelik</option>
            <option value="Düşük">Düşük Öncelik</option>
          </select>

          <select value={status} onChange={e => setStatus(e.target.value)}>
            <option value="todo">Yapılacak</option>
            <option value="in_progress">Devam Ediyor</option>
            <option value="done">Tamamlandı</option>
          </select>

          <select
            value={projectId}
            onChange={e => setProjectId(e.target.value)}
          >
            <option value="">Proje (opsiyonel)</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dueDate}
            onChange={e => setDueDate(e.target.value)}
            aria-label="Son tarih"
          />

          <div className="task-form-actions">
            <button type="submit">
              {editingId !== null ? "Güncelle" : "Ekle"}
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
            <h3>Görev Görünümü ({filteredTasks.length})</h3>
            <p className="panel-subtitle">
              Kanban veya klasik liste görünümü arasında anında geçiş yapın.
            </p>
          </div>

          <div className="filter-tabs" role="tablist">
            <button
              type="button"
              className={`filter-tab ${viewMode === "kanban" ? "active" : ""}`}
              onClick={() => setViewMode("kanban")}
            >
              🗂 Kanban Panosu
            </button>
            <button
              type="button"
              className={`filter-tab ${viewMode === "list" ? "active" : ""}`}
              onClick={() => setViewMode("list")}
            >
              📋 Liste Görünümü
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <input
            type="text"
            placeholder="Görev veya proje ara..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />

          {viewMode === "list" && (
            <div className="filter-tabs" role="tablist">
              {["Tümü", "Bekleyen", "Tamamlanan"].map(tab => (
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
          )}
        </div>

        {viewMode === "kanban" ? (
          <div className="kanban-board">
            {KANBAN_COLUMNS.map(col => {
              const colTasks = filteredTasks.filter(t => {
                const st = t.status || (t.completed ? "done" : "todo");
                return st === col.id;
              });

              return (
                <div
                  key={col.id}
                  className={`kanban-column ${dragOverCol === col.id ? "drag-over" : ""}`}
                  onDragOver={e => {
                    e.preventDefault();
                    setDragOverCol(col.id);
                  }}
                  onDragLeave={() => setDragOverCol(null)}
                  onDrop={e => {
                    e.preventDefault();
                    handleDrop(col.id);
                  }}
                >
                  <div className="kanban-column-header">
                    <span className={`badge ${col.badge}`}>{col.title}</span>
                    <span className="kanban-count">{colTasks.length}</span>
                  </div>

                  <div className="kanban-cards">
                    {colTasks.length === 0 ? (
                      <div className="kanban-empty">Buraya görev sürükleyin</div>
                    ) : (
                      colTasks.map(task => {
                        const linkedProject = getProjectName(task.projectId);
                        return (
                          <div
                            key={task.id}
                            className={`kanban-card ${draggingId === task.id ? "dragging" : ""}`}
                            draggable
                            onDragStart={() => setDraggingId(task.id)}
                            onDragEnd={() => {
                              setDraggingId(null);
                              setDragOverCol(null);
                            }}
                          >
                            <div className="kanban-card-top">
                              <span
                                className={`badge ${getPriorityBadge(task.priority)}`}
                              >
                                {task.priority}
                              </span>
                              {task.dueDate && (
                                <span className="kanban-date">📅 {task.dueDate}</span>
                              )}
                            </div>

                            <div
                              className={`kanban-card-title ${task.completed ? "completed" : ""}`}
                            >
                              {task.title}
                            </div>

                            {linkedProject && (
                              <div className="kanban-project">📁 {linkedProject}</div>
                            )}

                            <div className="kanban-card-footer">
                              <select
                                className="kanban-move-select"
                                value={col.id}
                                onChange={e =>
                                  moveTaskStatus(task.id, e.target.value)
                                }
                                aria-label="Durum değiştir"
                              >
                                <option value="todo">Yapılacak</option>
                                <option value="in_progress">Devam Ediyor</option>
                                <option value="done">Tamamlandı</option>
                              </select>

                              <div className="kanban-card-btns">
                                <button
                                  type="button"
                                  className="btn-warning btn-sm"
                                  onClick={() => handleEdit(task)}
                                >
                                  Düzenle
                                </button>
                                <button
                                  type="button"
                                  className="btn-danger btn-sm"
                                  disabled={!isAdmin}
                                  onClick={() => deleteTask(task.id)}
                                >
                                  Sil
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="empty-state">Bu görünümde gösterilecek görev yok.</div>
        ) : (
          <div className="task-items">
            {filteredTasks.map(task => {
              const linkedProject = getProjectName(task.projectId);

              return (
                <div
                  className={`task-item ${task.completed ? "is-done" : ""}`}
                  key={task.id}
                >
                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => toggleTask(task.id)}
                    aria-label={`${task.title} tamamlandı`}
                  />

                  <div className="task-content">
                    <div className="task-title-row">
                      <span className={task.completed ? "completed" : "task-title"}>
                        {task.title}
                      </span>
                      <span className={`badge ${getPriorityBadge(task.priority)}`}>
                        {task.priority}
                      </span>
                    </div>

                    {(linkedProject || task.dueDate) && (
                      <div className="task-meta">
                        {linkedProject && <span>📁 {linkedProject}</span>}
                        {task.dueDate && <span>📅 {task.dueDate}</span>}
                      </div>
                    )}
                  </div>

                  <div className="task-actions">
                    <button
                      type="button"
                      className="btn-warning"
                      onClick={() => handleEdit(task)}
                    >
                      Düzenle
                    </button>
                    <button
                      type="button"
                      className="btn-danger"
                      disabled={!isAdmin}
                      onClick={() => deleteTask(task.id)}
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

export default TaskList;
