function DepartmentCard({ department }) {
  const { code, name, icon, description, avgConsultationMins } = department;

  return (
    <div className="ql-card h-100 p-4 d-flex flex-column">
      <div className="d-flex justify-content-between align-items-start mb-3">
        <span className="ql-icon-box">
          <i className={`bi ${icon}`} aria-hidden="true" />
        </span>
        <span className="ql-dept-code">Code: {code}</span>
      </div>

      <h5 className="fw-bold mb-2">{name}</h5>
      <p className="text-muted small flex-grow-1 mb-3">{description}</p>

      <div className="pt-3 border-top d-flex justify-content-between align-items-center small">
        <span className="text-success fw-medium">
          <i className="bi bi-layers me-1" aria-hidden="true" />
          Independent Queue
        </span>
        <span className="text-muted">
          <i className="bi bi-clock me-1" aria-hidden="true" />
          ~{avgConsultationMins} min/patient
        </span>
      </div>
    </div>
  );
}

export default DepartmentCard;
