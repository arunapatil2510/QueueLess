import { Link } from 'react-router-dom';

function HeroSection() {
  return (
    <section id="top" className="ql-hero py-5">
      <div className="container-fluid container-xxl px-3 px-lg-4 py-3 py-lg-5">
        <div className="row align-items-center g-5">
          <div className="col-lg-6">
            <span className="ql-eyebrow mb-3">
              <span className="ql-live-dot bg-primary" />
              Real-Time Hospital Queue Platform
            </span>

            <h1 className="display-4 fw-bold mb-3 lh-sm">
              Zero Crowded Waiting Rooms.{' '}
              <span
                style={{
                  background: 'var(--ql-gradient-brand)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                Smart Virtual Tokens.
              </span>
            </h1>

            <p className="lead text-muted mb-4" style={{ fontSize: '1.08rem' }}>
              QueueLess empowers patients to book virtual tokens online or at
              reception, track live queue positions, and receive dynamic wait
              estimates synchronized in real time across every department.
            </p>

            <div className="d-flex flex-wrap gap-3 mb-4">
              <Link to="/register" className="btn btn-ql-primary px-4 py-2">
                <i className="bi bi-ticket-perforated me-2" />
                Register &amp; Get Token
              </Link>
              <Link to="/login" className="btn btn-ql-outline px-4 py-2">
                <i className="bi bi-box-arrow-in-right me-2" />
                Patient &amp; Staff Login
              </Link>
              <a
                href="#departments"
                className="btn btn-link text-decoration-none fw-semibold text-dark px-2 py-2"
              >
                Explore Departments <i className="bi bi-arrow-down-short" />
              </a>
            </div>

            <div className="row g-3 pt-2">
              <div className="col-4">
                <div className="ql-glass p-3 text-center">
                  <div className="fw-bold fs-4 font-heading text-primary">5</div>
                  <div className="small text-muted">Departments</div>
                </div>
              </div>
              <div className="col-4">
                <div className="ql-glass p-3 text-center">
                  <div className="fw-bold fs-4 font-heading text-success">4</div>
                  <div className="small text-muted">Role Portals</div>
                </div>
              </div>
              <div className="col-4">
                <div className="ql-glass p-3 text-center">
                  <div
                    className="fw-bold fs-4 font-heading"
                    style={{ color: 'var(--ql-violet)' }}
                  >
                    Live
                  </div>
                  <div className="small text-muted">Socket.IO Sync</div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="ql-preview-card p-4 p-sm-4">
              <div className="d-flex justify-content-between align-items-center mb-3 pb-3 border-bottom">
                <div className="d-flex align-items-center gap-3">
                  <span className="ql-icon-box-solid">
                    <i className="bi bi-heart-pulse" aria-hidden="true" />
                  </span>
                  <div>
                    <span className="badge rounded-pill bg-light border text-muted mb-1">
                      Illustrative Token Preview
                    </span>
                    <h5 className="fw-bold mb-0">General Medicine Queue</h5>
                  </div>
                </div>
                <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-2 rounded-pill d-inline-flex align-items-center gap-1">
                  <span className="ql-live-dot bg-success" />
                  Active
                </span>
              </div>

              <div className="ql-token-pill p-3 p-sm-4 mb-3">
                <div className="row align-items-center g-3">
                  <div className="col-sm-6">
                    <div className="small text-muted fw-medium">
                      Virtual Token
                    </div>
                    <div
                      className="display-5 fw-bold font-heading tabular-nums"
                      style={{ color: 'var(--ql-navy)' }}
                    >
                      GM-014
                    </div>
                    <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle rounded-pill mt-1">
                      Waiting &bull; Position #3
                    </span>
                  </div>
                  <div className="col-sm-6 ql-token-divider ps-sm-4">
                    <div className="mb-2">
                      <div className="small text-muted">Estimated Wait</div>
                      <div className="fw-bold fs-4 font-heading text-primary tabular-nums">
                        ~20 mins
                      </div>
                    </div>
                    <div className="progress" style={{ height: '8px' }}>
                      <div
                        className="progress-bar"
                        style={{
                          width: '70%',
                          background: 'var(--ql-gradient-brand)',
                        }}
                      />
                    </div>
                    <small className="text-muted">2 patients ahead</small>
                  </div>
                </div>
              </div>

              <div className="row g-2 text-center">
                <div className="col-4">
                  <div className="p-2 p-sm-3 rounded-4 bg-white border">
                    <div className="small text-muted">Now Serving</div>
                    <div className="fw-bold text-primary fs-6">GM-011</div>
                  </div>
                </div>
                <div className="col-4">
                  <div className="p-2 p-sm-3 rounded-4 bg-white border">
                    <div className="small text-muted">Patients Ahead</div>
                    <div className="fw-bold text-dark fs-6">2</div>
                  </div>
                </div>
                <div className="col-4">
                  <div className="p-2 p-sm-3 rounded-4 bg-white border">
                    <div className="small text-muted">Avg Consult</div>
                    <div className="fw-bold text-success fs-6">10 mins</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
