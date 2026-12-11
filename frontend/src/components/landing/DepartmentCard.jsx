const DEPT_ACCENTS = {
  GM: 'linear-gradient(135deg, #3867E8, #42C6E8)',
  DE: 'linear-gradient(135deg, #8B72E8, #3867E8)',
  OR: 'linear-gradient(135deg, #12B8A6, #10B981)',
  PA: 'linear-gradient(135deg, #42C6E8, #12B8A6)',
  DN: 'linear-gradient(135deg, #101B35, #3867E8)',
};

function DepartmentCard({ department }) {
  const { code, name, icon, description, avgConsultationMins } = department;
  const gradient = DEPT_ACCENTS[code] || DEPT_ACCENTS.GM;

  return (
    <div className="ql-card h-100 p-4 d-flex flex-column">
      <div className="d-flex justify-content-between align-items-start mb-3">
        <span
          className="d-inline-flex align-items-center justify-content-center text-white rounded-4"
          style={{
            width: '50px',
            height: '50px',
            background: gradient,
            boxShadow: '0 8px 18px rgba(16, 27, 53, 0.12)',
          }}
        >
          <i className={`bi ${icon} fs-4`} aria-hidden="true" />
        </span>
        <span className="ql-dept-code">Code: {code}</span>
      </div>

      <h5 className="fw-bold mb-2">{name}</h5>
      <p className="text-muted small flex-grow-1 mb-3">{description}</p>

      <div className="pt-3 border-top d-flex justify-content-between align-items-center small">
        <span className="badge rounded-pill bg-success-subtle text-success border border-success-subtle">
          <i className="bi bi-layers me-1" aria-hidden="true" />
          Independent Queue
        </span>
        <span className="text-muted fw-medium">
          <i className="bi bi-clock me-1 text-primary" aria-hidden="true" />
          ~{avgConsultationMins} min
        </span>
      </div>
    </div>
  );
}

export default DepartmentCard;
