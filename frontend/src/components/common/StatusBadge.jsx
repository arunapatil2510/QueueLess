const STATUS_STYLES = {
  waiting: {
    label: 'Waiting',
    className: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
  },
  in_consultation: {
    label: 'In Consultation',
    className: 'bg-primary-subtle text-primary-emphasis border border-primary-subtle',
  },
  completed: {
    label: 'Completed',
    className: 'bg-success-subtle text-success-emphasis border border-success-subtle',
  },
  skipped: {
    label: 'Skipped',
    className: 'bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-danger-subtle text-danger-emphasis border border-danger-subtle',
  },
};

function StatusBadge({ status }) {
  const config = STATUS_STYLES[status] || {
    label: status || 'Unknown',
    className: 'bg-light text-dark border',
  };

  return (
    <span className={`badge rounded-pill px-2 py-1 fw-medium ${config.className}`}>
      {config.label}
    </span>
  );
}

export default StatusBadge;
