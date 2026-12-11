import { Link, useLocation, useNavigate } from 'react-router-dom';
import BrandLogo from './BrandLogo';
import { useAuth } from '../../context/useAuth';
import { getDashboardPath } from '../../utils/roleRoutes';

function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="sticky-top ql-navbar">
      <nav
        className="navbar navbar-expand-lg py-2"
        aria-label="Primary Navigation"
      >
        <div className="container-fluid px-3 px-lg-4 px-xxl-5">
          <BrandLogo />

          <button
            className="navbar-toggler border-0 shadow-none"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#mainNavbar"
            aria-controls="mainNavbar"
            aria-expanded="false"
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon" />
          </button>

          <div className="collapse navbar-collapse" id="mainNavbar">
            <ul className="navbar-nav mx-auto mb-3 mb-lg-0 gap-lg-2 pt-3 pt-lg-0">
              <li className="nav-item">
                <a className="nav-link ql-nav-link" href="/#how-it-works">
                  <i className="bi bi-signpost-2 me-1 opacity-75" />
                  How It Works
                </a>
              </li>
              <li className="nav-item">
                <a className="nav-link ql-nav-link" href="/#departments">
                  <i className="bi bi-hospital me-1 opacity-75" />
                  Departments
                </a>
              </li>
              <li className="nav-item">
                <a className="nav-link ql-nav-link" href="/#features">
                  <i className="bi bi-grid me-1 opacity-75" />
                  Features
                </a>
              </li>
              {!isAuthenticated && (
                <li className="nav-item">
                  <Link
                    className={`nav-link ql-nav-link ${
                      location.pathname === '/login' ? 'active' : ''
                    }`}
                    to="/login"
                  >
                    <i className="bi bi-shield-lock me-1 opacity-75" />
                    Staff Login
                  </Link>
                </li>
              )}
            </ul>

            {isAuthenticated && user ? (
              <div className="d-flex flex-column flex-sm-row align-items-sm-center gap-2 pb-2 pb-lg-0">
                <span className="badge rounded-pill bg-white border text-dark px-3 py-2 shadow-sm">
                  <i className="bi bi-person-circle me-1 text-primary" />
                  {user.name}{' '}
                  <span className="text-uppercase text-muted ms-1">
                    ({user.role})
                  </span>
                </span>
                <Link
                  to={getDashboardPath(user.role)}
                  className="btn btn-ql-primary btn-sm px-3 py-2"
                >
                  <i className="bi bi-speedometer2 me-1" />
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-outline-danger btn-sm px-3 py-2 rounded-3"
                >
                  <i className="bi bi-box-arrow-right me-1" />
                  Logout
                </button>
              </div>
            ) : (
              <div className="d-flex flex-column flex-sm-row gap-2 pb-2 pb-lg-0">
                <Link
                  to="/login"
                  className="btn btn-ql-outline btn-sm px-3 py-2"
                >
                  <i className="bi bi-box-arrow-in-right me-1" />
                  Login
                </Link>
                <Link
                  to="/register"
                  className="btn btn-ql-primary btn-sm px-3 py-2"
                >
                  <i className="bi bi-person-plus me-1" />
                  Patient Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
