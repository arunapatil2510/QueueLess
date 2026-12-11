const STATUS_STYLES = {
  waiting: {
    label: 'Waiting',
    dot: '#f59e0b',
    className: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
  },
  in_consultation: {
    label: 'In Consultation',
    dot: '#3867E8',
    className: 'bg-primary-subtle text-primary-emphasis border border-primary-subtle',
  },
  completed: {
    label: 'Completed',
    dot: '#12B8A6',
    className: 'bg-success-subtle text-success-emphasis border border-success-subtle',
  },
  skipped: {
    label: 'Skipped',
    dot: '#64748b',
    className: 'bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle',
  },
  cancelled: {
    label: 'Cancelled',
    dot: '#ef4444',
    className: 'bg-danger-subtle text-danger-emphasis border border-danger-subtle',
  },
};

function StatusBadge({ status }) {
  const config = STATUS_STYLES[status] || {
    label: status || 'Unknown',
    dot: '#64748b',
    className: 'bg-light text-dark border',
  };

  return (
    <span
      className={`badge rounded-pill d-inline-flex align-items-center gap-1 px-2 py-1 fw-semibold ${config.className}`}
    >
      <span
        style={{
          width: '6px',
          height: '6px',
          borderRadius: '999px',
          backgroundColor: config.dot,
          display: 'inline-block',
        }}
      />
      {config.label}
    </span>
  );
}

export default StatusBadge;
