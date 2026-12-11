function QueueBreakdownChart({ title = 'Queue Distribution', segments }) {
  const total = segments.reduce((sum, seg) => sum + (seg.value || 0), 0);

  return (
    <div className="ql-card-static p-3 p-sm-4 h-100">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h6 className="fw-bold mb-0">{title}</h6>
        <span className="badge rounded-pill bg-light text-dark border tabular-nums">
          Total: {total}
        </span>
      </div>

      {total === 0 ? (
        <div className="py-3 text-center small text-muted">
          No token activity recorded yet for today.
        </div>
      ) : (
        <>
          <div
            className="d-flex rounded-pill overflow-hidden mb-3"
            style={{ height: '14px', backgroundColor: '#e2e8f0' }}
            role="img"
            aria-label={title}
          >
            {segments.map((seg) => {
              if (!seg.value) return null;
              const pct = (seg.value / total) * 100;
              return (
                <div
                  key={seg.label}
                  title={`${seg.label}: ${seg.value} (${Math.round(pct)}%)`}
                  style={{
                    width: `${pct}%`,
                    backgroundColor: seg.color,
                    transition: 'width 0.35s ease',
                  }}
                />
              );
            })}
          </div>

          <div className="row g-2">
            {segments.map((seg) => {
              const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
              return (
                <div key={seg.label} className="col-6 col-sm-4 col-md-6 col-xl">
                  <div className="d-flex align-items-center gap-2 p-2 rounded-3 bg-white border">
                    <span
                      style={{
                        width: '10px',
                        height: '10px',
                        borderRadius: '3px',
                        backgroundColor: seg.color,
                        flexShrink: 0,
                      }}
                    />
                    <div className="min-w-0 flex-grow-1">
                      <div
                        className="text-muted text-truncate"
                        style={{ fontSize: '0.72rem' }}
                      >
                        {seg.label}
                      </div>
                      <div className="fw-bold small tabular-nums text-dark">
                        {seg.value}{' '}
                        <span className="text-muted fw-normal">({pct}%)</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export default QueueBreakdownChart;
