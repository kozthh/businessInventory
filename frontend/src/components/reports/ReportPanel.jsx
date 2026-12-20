export default function ReportPanel({
  title,
  description,
  status,
  error,
  onRetry,
  children,
}) {
  return (
    <section className="report-card" aria-label={title}>
      <header className="report-card-header">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </header>
      <div className="report-card-content">
        {status === "loading" && (
          <div className="report-state" role="status" aria-live="polite">
            <span className="visually-hidden">Loading report…</span>
            <div className="report-skeleton" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
          </div>
        )}
        {status === "error" && (
          <div className="report-state report-state-error" role="alert">
            <p>{error}</p>
            <button type="button" className="report-button report-button-secondary" onClick={onRetry}>
              Retry
            </button>
          </div>
        )}
        {status === "empty" && (
          <div className="report-state report-state-empty">
            <span className="report-empty-icon" aria-hidden="true">▤</span>
            <p>No sales in this period.</p>
          </div>
        )}
        {status === "success" && children}
      </div>
    </section>
  );
}
