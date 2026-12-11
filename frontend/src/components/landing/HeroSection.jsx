import { Link } from 'react-router-dom';
import heroQueueImg from '../../assets/hero-hospital-queue.jpg';

function HeroSection() {
  return (
    <section id="top" className="ql-landing-hero py-5">
      <div className="container-fluid px-3 px-lg-4 px-xxl-5 py-3 py-lg-5">
        <div className="row align-items-center g-5">
          {/* Left Column: Branding, Headline, Description & CTAs */}
          <div className="col-lg-6">
            <span className="ql-eyebrow-purple mb-3">
              <i className="bi bi-hospital-fill" aria-hidden="true" />
              QueueLess &bull; Smart Hospital Queue System
            </span>

            <h1 className="display-4 fw-bold mb-3 lh-sm">
              Skip the Queue.{' '}
              <span
                style={{
                  background: 'linear-gradient(135deg, #6d4aff 0%, #3867e8 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                Save Your Time.
              </span>
            </h1>

            <p
              className="lead text-muted mb-4"
              style={{ fontSize: '1.1rem', maxWidth: '560px' }}
            >
              Experience smarter healthcare with virtual tokens, real-time queue
              tracking and seamless hospital visits.
            </p>

            <div className="d-flex flex-column flex-sm-row flex-wrap align-items-stretch align-items-sm-center gap-2 gap-sm-3 mb-4">
              <Link to="/register" className="btn btn-ql-purple px-4 py-2 text-center">
                <i className="bi bi-rocket-takeoff me-2" />
                Get Started
              </Link>
              <a href="#features" className="btn btn-ql-outline px-4 py-2 text-center">
                <i className="bi bi-grid me-2" />
                Explore Features
              </a>
              <Link
                to="/login"
                className="btn btn-link text-decoration-none fw-semibold text-dark px-2 py-2 text-center"
              >
                Patient &amp; Staff Login{' '}
                <i className="bi bi-arrow-right-short" />
              </Link>
            </div>

            <div className="row g-2 g-sm-3 pt-2" style={{ maxWidth: '520px' }}>
              <div className="col-4">
                <div className="bg-white rounded-4 p-2 p-sm-3 text-center shadow-sm border">
                  <div
                    className="fw-bold fs-4 font-heading"
                    style={{ color: '#6d4aff' }}
                  >
                    5
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                    Departments
                  </div>
                </div>
              </div>
              <div className="col-4">
                <div className="bg-white rounded-4 p-2 p-sm-3 text-center shadow-sm border">
                  <div className="fw-bold fs-4 font-heading text-primary">4</div>
                  <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                    Role Portals
                  </div>
                </div>
              </div>
              <div className="col-4">
                <div className="bg-white rounded-4 p-2 p-sm-3 text-center shadow-sm border">
                  <div className="fw-bold fs-4 font-heading text-success">
                    Live
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                    Token Sync
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Large Hospital Waiting Area & Digital Queue Display Photo */}
          <div className="col-lg-6">
            <div className="ql-hero-photo-frame">
              <img
                src={heroQueueImg}
                alt="Modern hospital waiting area with reception desk and digital queue token display screen"
                className="ql-hero-photo"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
