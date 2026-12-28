import { useMemo, useState } from "react";
import { useBusiness } from "../context/useBusiness";
import "./CalendarView.css";

const WEEK_DAYS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

function toIsoDate(year, monthIndex, day) {
  const m = String(monthIndex + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function CalendarView({ onNavigate }) {
  const { projects, tasks, invoices, campaigns } = useBusiness();
  const [todayInfo] = useState(() => {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth(),
      iso: toIsoDate(now.getFullYear(), now.getMonth(), now.getDate())
    };
  });
  const todayIso = todayInfo.iso;

  const [viewYear, setViewYear] = useState(todayInfo.year);
  const [viewMonth, setViewMonth] = useState(todayInfo.month);
  const [selectedDate, setSelectedDate] = useState(todayIso);

  const eventsByDate = useMemo(() => {
    const map = new Map();
    function push(date, ev) {
      if (!date) return;
      const list = map.get(date) || [];
      list.push(ev);
      map.set(date, list);
    }

    projects.forEach(p => {
      if (p.deadline) {
        push(p.deadline, {
          id: `proj-${p.id}`,
          type: "project",
          label: `Proje: ${p.name}`,
          status: p.status,
          page: "projects"
        });
      }
    });

    tasks.forEach(t => {
      if (t.dueDate) {
        push(t.dueDate, {
          id: `task-${t.id}`,
          type: "task",
          label: `Görev: ${t.title}`,
          status: t.completed ? "Tamamlandı" : t.priority,
          page: "tasks"
        });
      }
    });

    invoices.forEach(inv => {
      if (inv.dueDate) {
        push(inv.dueDate, {
          id: `inv-${inv.id}`,
          type: "invoice",
          label: `${inv.type === "quote" ? "Teklif" : "Fatura"}: ${inv.invoiceNumber}`,
          status: inv.status,
          page: "invoices"
        });
      }
    });

    campaigns.forEach(cp => {
      if (cp.deliverableDate) {
        push(cp.deliverableDate, {
          id: `camp-${cp.id}`,
          type: "campaign",
          label: `Kampanya: ${cp.name}`,
          status: cp.deliverable || cp.status,
          page: "campaigns"
        });
      }
    });

    return map;
  }, [projects, tasks, invoices, campaigns]);

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(y => y - 1);
    } else {
      setViewMonth(m => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(y => y + 1);
    } else {
      setViewMonth(m => m + 1);
    }
  }

  function goToday() {
    setViewYear(todayInfo.year);
    setViewMonth(todayInfo.month);
    setSelectedDate(todayIso);
  }

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
  // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < startOffset; i++) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(toIsoDate(viewYear, viewMonth, day));
  }

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(
    "tr-TR",
    { month: "long", year: "numeric" }
  );

  const selectedEvents = eventsByDate.get(selectedDate) || [];

  return (
    <div className="calendar-page">
      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h3 style={{ textTransform: "capitalize" }}>{monthLabel}</h3>
            <p className="panel-subtitle">
              Tüm proje teslimleri, görev tarihleri, fatura vadeleri ve kampanya yayınları
            </p>
          </div>
          <div className="calendar-nav">
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={prevMonth}
            >
              ← Önceki
            </button>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={goToday}
            >
              Bugün
            </button>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={nextMonth}
            >
              Sonraki →
            </button>
          </div>
        </div>

        <div className="calendar-legend">
          <span className="legend-pill type-project">Proje Teslimi</span>
          <span className="legend-pill type-task">Görev Son Tarihi</span>
          <span className="legend-pill type-invoice">Fatura / Teklif Vadesi</span>
          <span className="legend-pill type-campaign">Kampanya İçerik Teslimi</span>
        </div>

        <div className="calendar-grid">
          {WEEK_DAYS.map(d => (
            <div key={d} className="calendar-weekday">
              {d}
            </div>
          ))}

          {cells.map((iso, idx) => {
            if (!iso) {
              return <div key={`empty-${idx}`} className="calendar-cell empty" />;
            }
            const dayNum = Number(iso.slice(8));
            const dayEvents = eventsByDate.get(iso) || [];
            const isToday = iso === todayIso;
            const isSelected = iso === selectedDate;

            return (
              <button
                key={iso}
                type="button"
                className={`calendar-cell ${isToday ? "today" : ""} ${
                  isSelected ? "selected" : ""
                }`}
                onClick={() => setSelectedDate(iso)}
              >
                <span className="calendar-day-num">{dayNum}</span>
                <div className="calendar-events-mini">
                  {dayEvents.slice(0, 3).map(ev => (
                    <span
                      key={ev.id}
                      className={`calendar-dot type-${ev.type}`}
                      title={ev.label}
                    >
                      {ev.label}
                    </span>
                  ))}
                  {dayEvents.length > 3 && (
                    <span className="calendar-more">
                      +{dayEvents.length - 3} daha
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h3>Seçili Gün: {selectedDate}</h3>
            <p className="panel-subtitle">
              {selectedEvents.length} planlı etkinlik / teslim tarihi
            </p>
          </div>
        </div>

        {selectedEvents.length === 0 ? (
          <div className="empty-state">
            Bu tarih için planlanmış bir teslim veya vade bulunmuyor.
          </div>
        ) : (
          <div className="mini-list">
            {selectedEvents.map(ev => (
              <div className="mini-row" key={ev.id}>
                <div>
                  <div className="mini-row-title">{ev.label}</div>
                  <div className="mini-row-sub">Durum / Detay: {ev.status}</div>
                </div>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={() => onNavigate(ev.page)}
                >
                  Sayfaya Git →
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default CalendarView;
