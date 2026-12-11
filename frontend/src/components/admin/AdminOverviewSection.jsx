import StatWidget from '../dashboard/StatWidget';
import QueueBreakdownChart from '../dashboard/QueueBreakdownChart';

function AdminOverviewSection({ stats, dateKey, departments }) {
  const maxConsultMins = Math.max(
    20,
    ...departments.map((d) => d.avgConsultationMinutes || 10)
  );

  return (
    <div className="d-flex flex-column gap-4">
      {/* Top 4 Directory KPIs */}
      <div className="row g-3">
        <div className="col-12 col-sm-6 col-xl-3">
          <StatWidget
            label="Total Patients"
            value={stats?.totalPatients ?? 0}
            icon="bi-people"
            accent="blue"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatWidget
            label="Doctors"
            value={stats?.totalDoctors ?? 0}
            icon="bi-clipboard2-pulse"
            accent="teal"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatWidget
            label="Receptionists"
            value={stats?.totalReceptionists ?? 0}
            icon="bi-person-workspace"
            accent="violet"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatWidget
            label="Active Units"
            value={stats?.totalActiveDepartments ?? 0}
            icon="bi-hospital"
            accent="navy"
            hint={dateKey ? `Today: ${dateKey}` : undefined}
          />
        </div>
      </div>

      {/* 2-Column Real-Data Visual Analytics */}
      <div className="row g-3 align-items-stretch">
        <div className="col-xl-6">
          <QueueBreakdownChart
            title="Today's Hospital Token Distribution"
            segments={[
              {
                label: 'Waiting',
                value: stats?.waitingTokens ?? 0,
                color: '#F59E0B',
              },
              {
                label: 'Consulting',
                value: stats?.inConsultationTokens ?? 0,
                color: '#3867E8',
              },
              {
                label: 'Completed',
                value: stats?.completedConsultations ?? 0,
                color: '#12B8A6',
              },
              {
                label: 'Skipped',
                value: stats?.skippedTokens ?? 0,
                color: '#64748B',
              },
              {
                label: 'Cancelled',
                value: stats?.cancelledTokens ?? 0,
                color: '#EF4444',
              },
            ]}
          />
        </div>

        {/* Real Department Benchmark Bar Chart */}
        <div className="col-xl-6">
          <div className="ql-card-static p-3 p-sm-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0">
                Department Consultation Benchmark
              </h6>
              <span className="badge rounded-pill bg-light text-dark border">
                {departments.length} Units
              </span>
            </div>

            {departments.length === 0 ? (
              <div className="py-3 text-center small text-muted">
                No departments configured yet.
              </div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {departments.map((dept) => {
                  const pct = Math.min(
                    100,
                    Math.round((dept.avgConsultationMinutes / maxConsultMins) * 100)
                  );
                  return (
                    <div key={dept._id}>
                      <div className="d-flex justify-content-between align-items-center small mb-1">
                        <span className="fw-semibold text-dark">
                          {dept.name}{' '}
                          <span className="ql-dept-code ms-1">{dept.code}</span>
                        </span>
                        <span className="tabular-nums text-muted fw-medium">
                          {dept.avgConsultationMinutes} min
                        </span>
                      </div>
                      <div className="progress" style={{ height: '8px' }}>
                        <div
                          className="progress-bar"
                          style={{
                            width: `${pct}%`,
                            background: dept.isActive
                              ? 'var(--ql-gradient-brand)'
                              : '#94a3b8',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Department Status Snapshot Table */}
      <section className="ql-card-static p-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h6 className="fw-bold mb-0">Department Queue Status</h6>
          <span className="small text-muted">
            Today&apos;s Total Tokens:{' '}
            <strong className="text-dark tabular-nums">
              {stats?.todayTotalTokens ?? 0}
            </strong>
          </span>
        </div>

        {departments.length === 0 ? (
          <div className="text-center py-3 text-muted small">
            No departments found.
          </div>
        ) : (
          <>
            <div className="d-md-none d-flex flex-column gap-2">
              {departments.map((dept) => (
                <div
                  key={dept._id}
                  className="p-3 rounded-4 bg-white border d-flex justify-content-between align-items-center gap-2"
                >
                  <div>
                    <div className="fw-semibold text-dark">{dept.name}</div>
                    <div className="small text-muted">
                      <span className="ql-dept-code me-2">{dept.code}</span>
                      {dept.avgConsultationMinutes} mins
                    </div>
                  </div>
                  <div className="d-flex flex-column align-items-end gap-1">
                    <span
                      className={`badge rounded-pill ${
                        dept.isActive
                          ? 'bg-success-subtle text-success border border-success-subtle'
                          : 'bg-danger-subtle text-danger border border-danger-subtle'
                      }`}
                    >
                      {dept.isActive ? 'Active' : 'Inactive'}
                    </span>
                    <span
                      className={`badge rounded-pill ${
                        dept.isQueuePaused
                          ? 'bg-secondary-subtle text-secondary border'
                          : 'bg-primary-subtle text-primary border border-primary-subtle'
                      }`}
                    >
                      {dept.isQueuePaused ? 'Paused' : 'Running'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="table-responsive d-none d-md-block">
              <table className="table ql-table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Department</th>
                    <th>Code</th>
                    <th>Avg Consult</th>
                    <th>Status</th>
                    <th>Queue</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map((dept) => (
                    <tr key={dept._id}>
                      <td className="fw-semibold text-dark">{dept.name}</td>
                      <td>
                        <span className="ql-dept-code">{dept.code}</span>
                      </td>
                      <td className="small text-muted tabular-nums">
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
          </>
        )}
      </section>
    </div>
  );
}

export default AdminOverviewSection;
