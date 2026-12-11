const ACCENT_MAP = {
  blue: 'linear-gradient(135deg, #3867E8, #42C6E8)',
  teal: 'linear-gradient(135deg, #12B8A6, #10B981)',
  violet: 'linear-gradient(135deg, #8B72E8, #3867E8)',
  amber: 'linear-gradient(135deg, #F59E0B, #F97316)',
  rose: 'linear-gradient(135deg, #EF4444, #EC4899)',
  navy: 'linear-gradient(135deg, #101B35, #3867E8)',
};

function StatWidget({ label, value, icon, accent = 'blue', hint }) {
  const bgGradient = ACCENT_MAP[accent] || ACCENT_MAP.blue;

  return (
    <div className="ql-card p-3 h-100 d-flex align-items-center gap-3">
      <div
        className="flex-shrink-0 d-flex align-items-center justify-content-center text-white rounded-4"
        style={{
          width: '48px',
          height: '48px',
          background: bgGradient,
          boxShadow: '0 8px 18px rgba(16, 27, 53, 0.12)',
        }}
      >
        <i className={`bi ${icon} fs-5`} aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-grow-1">
        <div className="small text-muted fw-medium text-truncate">{label}</div>
        <div className="fs-3 fw-bold font-heading tabular-nums lh-sm text-dark">
          {value}
        </div>
        {hint && (
          <div className="text-muted text-truncate" style={{ fontSize: '0.72rem' }}>
            {hint}
          </div>
        )}
      </div>
    </div>
  );
}

export default StatWidget;
