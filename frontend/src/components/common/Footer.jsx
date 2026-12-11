import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';
import { HOSPITAL_DEPARTMENTS } from '../../data/landingData';

const CURRENT_YEAR = new Date().getFullYear();

function Footer() {
  return (
    <footer className="ql-footer pt-5 pb-4 mt-auto">
      <div className="container-fluid px-3 px-lg-4 px-xxl-5">
        <div className="row g-4 pb-4 border-bottom border-light border-opacity-10">
          <div className="col-lg-4 col-md-6">
            <div className="mb-3">
              <BrandLogo lightText />
            </div>
            <p className="small text-secondary mb-3" style={{ maxWidth: '340px' }}>
              Virtual hospital token &amp; real-time outpatient queue platform
              connecting patients, receptionists, doctors, and administrators.
            </p>
            <div className="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill bg-white bg-opacity-10 small text-light">
              <span className="ql-live-dot bg-info" />
              <span>Real-Time Socket.IO Queue Sync</span>
            </div>
          </div>

          <div className="col-12 col-sm-6 col-lg-2">
            <h6 className="text-white fw-semibold mb-3">Platform</h6>
            <ul className="list-unstyled d-flex flex-column gap-2 small mb-0">
              <li>
                <a href="/#top">Home</a>
              </li>
              <li>
                <a href="/#how-it-works">How It Works</a>
              </li>
              <li>
                <a href="/#departments">Departments</a>
              </li>
              <li>
                <a href="/#features">Features</a>
              </li>
            </ul>
          </div>

          <div className="col-12 col-sm-6 col-lg-3">
            <h6 className="text-white fw-semibold mb-3">Departments</h6>
            <ul className="list-unstyled d-flex flex-column gap-2 small mb-0">
              {HOSPITAL_DEPARTMENTS.map((dept) => (
                <li key={dept.id}>
                  <a href="/#departments">
                    {dept.name}{' '}
                    <span className="opacity-75">({dept.code})</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-lg-3 col-md-6">
            <h6 className="text-white fw-semibold mb-3">Portals</h6>
            <ul className="list-unstyled d-flex flex-column gap-2 small mb-3">
              <li>
                <Link to="/register">
                  <i className="bi bi-person-plus me-2 text-info" />
                  Patient Registration
                </Link>
              </li>
              <li>
                <Link to="/login">
                  <i className="bi bi-box-arrow-in-right me-2 text-info" />
                  Patient Login
                </Link>
              </li>
              <li>
                <Link to="/login">
                  <i className="bi bi-shield-lock me-2 text-info" />
                  Staff &amp; Admin Login
                </Link>
              </li>
            </ul>
            <p className="small text-secondary mb-0">
              Doctor &amp; receptionist credentials are issued by the Hospital
              Administrator.
            </p>
          </div>
        </div>

        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center pt-4 gap-2 small text-secondary">
          <span>
            &copy; {CURRENT_YEAR} QueueLess — Smart Hospital Queue Management.
          </span>
          <span>React &bull; Node.js &bull; Express &bull; MongoDB &bull; Socket.IO</span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
