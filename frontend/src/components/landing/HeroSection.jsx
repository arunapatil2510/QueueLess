import { Link } from 'react-router-dom';

function HeroSection() {
  return (
    <section id="top" className="ql-hero py-5">
      <div className="container py-3 py-lg-5">
        <div className="row align-items-center g-5">
          <div className="col-lg-6">
            <span className="ql-eyebrow mb-3">
              <i className="bi bi-stars" aria-hidden="true" />
              Smart Outpatient Queue Management
            </span>

            <h1 className="display-5 fw-bold mb-3 lh-sm">
              Skip the Crowded Waiting Room with{' '}
              <span style={{ color: 'var(--ql-primary)' }}>
                Virtual Hospital Tokens
              </span>
            </h1>

            <p className="lead text-muted mb-4" style={{ fontSize: '1.08rem' }}>
              QueueLess lets patients generate virtual tokens online or at
              reception, track their exact queue position, and view dynamically
              calculated waiting times across every hospital department.
            </p>

            <div className="d-flex flex-column flex-sm-row gap-3 mb-4">
              <Link to="/register" className="btn btn-ql-primary px-4 py-2">
                <i className="bi bi-ticket-perforated me-2" />
                Register &amp; Get Token
              </Link>
              <a
                href="#departments"
                className="btn btn-ql-outline px-4 py-2 text-center"
              >
                <i className="bi bi-building me-2" />
                View Departments
              </a>
            </div>

            <div className="row g-3 pt-2">
              <div className="col-4">
                <div className="fw-bold fs-4 font-heading text-dark">5</div>
                <div className="small text-muted">Specialized Departments</div>
              </div>
              <div className="col-4">
                <div className="fw-bold fs-4 font-heading text-dark">4</div>
                <div className="small text-muted">Role-Based Portals</div>
              </div>
              <div className="col-4">
                <div className="fw-bold fs-4 font-heading text-dark">Live</div>
                <div className="small text-muted">Dynamic Wait Estimates</div>
              </div>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="ql-preview-card p-4 p-sm-4">
              <div className="d-flex justify-content-between align-items-center mb-3 pb-3 border-bottom">
                <div>
                  <span className="badge rounded-pill text-bg-light border text-secondary mb-1">
                    Illustrative Token Preview
                  </span>
                  <h5 className="fw-bold mb-0">General Medicine Queue</h5>
                </div>
                <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-2 rounded-pill">
                  <i className="bi bi-circle-fill me-1" style={{ fontSize: '0.5rem' }} />
                  Queue Active
                </span>
              </div>

              <div className="ql-token-pill p-3 p-sm-4 mb-3">
                <div className="row align-items-center g-3">
                  <div className="col-sm-6">
                    <div className="small text-muted fw-medium">
                      Your Virtual Token
                    </div>
                    <div
                      className="display-6 fw-bold font-heading"
                      style={{ color: 'var(--ql-primary-dark)' }}
                    >
                      GM-014
                    </div>
                    <span className="badge text-bg-warning bg-opacity-25 text-dark mt-1">
                      Status: Waiting
                    </span>
                  </div>
                  <div className="col-sm-6 ql-token-divider ps-sm-4">
                    <div className="mb-2">
                      <div className="small text-muted">Queue Position</div>
                      <div className="fw-bold fs-5 text-dark">
                        #3 in Queue
                      </div>
                    </div>
                    <div>
                      <div className="small text-muted">
                        Estimated Wait Time
                      </div>
                      <div className="fw-bold fs-5 text-dark">~20 mins</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="row g-2 text-center">
                <div className="col-4">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="small text-muted">Now Serving</div>
                    <div className="fw-bold text-dark">GM-011</div>
                  </div>
                </div>
                <div className="col-4">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="small text-muted">Ahead of You</div>
                    <div className="fw-bold text-dark">2 Patients</div>
                  </div>
                </div>
                <div className="col-4">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="small text-muted">Avg Consult</div>
                    <div className="fw-bold text-dark">10 mins</div>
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
