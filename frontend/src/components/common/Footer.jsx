import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';
import { HOSPITAL_DEPARTMENTS } from '../../data/landingData';

const CURRENT_YEAR = new Date().getFullYear();

function Footer() {
  return (
    <footer className="ql-footer pt-5 pb-4 mt-auto">
      <div className="container">
        <div className="row g-4 pb-4 border-bottom border-secondary border-opacity-25">
          <div className="col-lg-4 col-md-6">
            <div className="mb-3">
              <BrandLogo lightText />
            </div>
            <p className="small text-secondary mb-3" style={{ maxWidth: '320px' }}>
              A modern virtual token and hospital queue management platform built
              to reduce physical waiting lines and improve outpatient care
              coordination.
            </p>
            <div className="d-flex align-items-center gap-2 small text-light opacity-75">
              <i className="bi bi-shield-check text-info" />
              <span>Single Hospital Multi-Department Portal</span>
            </div>
          </div>

          <div className="col-lg-2 col-md-6 col-6">
            <h6 className="text-white fw-semibold mb-3">Navigation</h6>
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

          <div className="col-lg-3 col-md-6 col-6">
            <h6 className="text-white fw-semibold mb-3">Departments</h6>
            <ul className="list-unstyled d-flex flex-column gap-2 small mb-0">
              {HOSPITAL_DEPARTMENTS.map((dept) => (
                <li key={dept.id}>
                  <a href="/#departments">
                    {dept.name} ({dept.code})
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-lg-3 col-md-6">
            <h6 className="text-white fw-semibold mb-3">Portals</h6>
            <ul className="list-unstyled d-flex flex-column gap-2 small mb-3">
              <li>
                <Link to="/register">Patient Registration</Link>
              </li>
              <li>
                <Link to="/login">Patient Login</Link>
              </li>
              <li>
                <Link to="/login">Staff &amp; Admin Login</Link>
              </li>
            </ul>
            <p className="small text-secondary mb-0">
              Note: Doctor and receptionist accounts are provisioned exclusively
              by the Hospital Administrator.
            </p>
          </div>
        </div>

        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center pt-4 gap-2 small text-secondary">
          <span>
            &copy; {CURRENT_YEAR} QueueLess Hospital Queue Management System.
          </span>
          <span>Built with React, Bootstrap &amp; Node.js</span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
