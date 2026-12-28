function StatCard({ title, value, description, accent = "default", onClick }) {
  return (
    <div
      className={`stat-card accent-${accent} ${onClick ? "clickable" : ""}`}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? e => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      <div className="stat-card-top">
        <p className="stat-title">{title}</p>
        <span className="stat-accent-dot" />
      </div>
      <h2>{value}</h2>
      <span>{description}</span>
    </div>
  );
}

export default StatCard;
