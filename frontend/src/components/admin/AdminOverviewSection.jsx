function AdminOverviewSection({ stats, dateKey, departments }) {
  const userCards = [
    {
      label: 'Total Patients',
      value: stats?.totalPatients ?? 0,
      icon: 'bi-people',
      tone: 'text-primary',
    },
    {
      label: 'Doctors',
      value: stats?.totalDoctors ?? 0,
      icon: 'bi-clipboard2-pulse',
      tone: 'text-success',
    },
    {
      label: 'Receptionists',
      value: stats?.totalReceptionists ?? 0,
      icon: 'bi-person-workspace',
      tone: 'text-info',
    },
    {
      label: 'Active Departments',
      value: stats?.totalActiveDepartments ?? 0,
      icon: 'bi-hospital',
      tone: 'text-dark',
    },
  ];

  const tokenCards = [
    {
      label: "Today's Total Tokens",
      value: stats?.todayTotalTokens ?? 0,
      tone: 'text-dark',
    },
    {
      label: 'Waiting',
      value: stats?.waitingTokens ?? 0,
      tone: 'text-warning-emphasis',
    },
    {
      label: 'In Consultation',
      value: stats?.inConsultationTokens ?? 0,
      tone: 'text-primary',
    },
    {
      label: 'Completed',
      value: stats?.completedConsultations ?? 0,
      tone: 'text-success',
    },
    {
      label: 'Skipped',
      value: stats?.skippedTokens ?? 0,
      tone: 'text-secondary',
    },
    {
      label: 'Cancelled',
      value: stats?.cancelledTokens ?? 0,
      tone: 'text-danger',
    },
  ];

  return (
    <div className="d-flex flex-column gap-4">
      <section>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-bold mb-0">Hospital Directory Summary</h5>
          {dateKey && (
            <span className="small text-muted">Date Key: {dateKey}</span>
          )}
        </div>

        <div className="row g-3">
          {userCards.map((card) => (
            <div key={card.label} className="col-6 col-md-3">
              <div className="ql-card p-3 h-100">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="small text-muted">{card.label}</span>
                  <i className={`bi ${card.icon} ${card.tone}`} aria-hidden="true" />
                </div>
                <div className={`fs-3 fw-bold ${card.tone}`}>{card.value}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h5 className="fw-bold mb-3">Today&apos;s Queue Metrics</h5>
        <div className="row g-3">
          {tokenCards.map((card) => (
            <div key={card.label} className="col-6 col-md-4 col-lg-2">
              <div className="ql-card p-3 h-100">
                <div className="small text-muted mb-1">{card.label}</div>
                <div className={`fs-4 fw-bold ${card.tone}`}>{card.value}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="ql-card p-4">
        <h5 className="fw-bold mb-3">Department Status Snapshot</h5>
        {departments.length === 0 ? (
          <div className="text-center py-3 text-muted small">
            No departments found.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead className="table-light">
                <tr className="small text-muted">
                  <th>Department</th>
                  <th>Code</th>
                  <th>Avg Consult</th>
                  <th>Department Status</th>
                  <th>Queue Operations</th>
                </tr>
              </thead>
              <tbody>
                {departments.map((dept) => (
                  <tr key={dept._id}>
                    <td className="fw-semibold text-dark">{dept.name}</td>
                    <td>
                      <span className="ql-dept-code">{dept.code}</span>
                    </td>
                    <td className="small text-muted">
                      {dept.avgConsultationMinutes} mins
                    </td>
                    <td>
                      <span
                        className={`badge rounded-pill ${
                          dept.isActive
                            ? 'bg-success-subtle text-success border border-success-subtle'
                            : 'bg-danger-subtle text-danger border border-danger-subtle'
                        }`}
                      >
                        {dept.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge rounded-pill ${
                          dept.isQueuePaused
                            ? 'bg-secondary-subtle text-secondary border'
                            : 'bg-primary-subtle text-primary border border-primary-subtle'
                        }`}
                      >
                        {dept.isQueuePaused ? 'Paused' : 'Running'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default AdminOverviewSection;
