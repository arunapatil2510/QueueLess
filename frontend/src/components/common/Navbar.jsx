import { Link, useNavigate } from 'react-router-dom';
import BrandLogo from './BrandLogo';
import { useAuth } from '../../context/useAuth';
import { getDashboardPath } from '../../utils/roleRoutes';

function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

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
        <div className="container">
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
            <ul className="navbar-nav mx-auto mb-3 mb-lg-0 gap-lg-3 pt-3 pt-lg-0">
              <li className="nav-item">
                <a className="nav-link ql-nav-link" href="/#how-it-works">
                  How It Works
                </a>
              </li>
              <li className="nav-item">
                <a className="nav-link ql-nav-link" href="/#departments">
                  Departments
                </a>
              </li>
              <li className="nav-item">
                <a className="nav-link ql-nav-link" href="/#features">
                  Features
                </a>
              </li>
              {!isAuthenticated && (
                <li className="nav-item">
                  <Link className="nav-link ql-nav-link" to="/login">
                    Staff Login
                  </Link>
                </li>
              )}
            </ul>

            {isAuthenticated && user ? (
              <div className="d-flex flex-column flex-sm-row align-items-sm-center gap-2 pb-2 pb-lg-0">
                <span className="badge rounded-pill text-bg-light border text-dark px-3 py-2">
                  <i className="bi bi-person-circle me-1 text-success" />
                  {user.name} ({user.role})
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
                  className="btn btn-outline-danger btn-sm px-3 py-2"
                >
                  <i className="bi bi-box-arrow-right me-1" />
                  Logout
                </button>
              </div>
            ) : (
              <div className="d-flex flex-column flex-sm-row gap-2 pb-2 pb-lg-0">
                <Link to="/login" className="btn btn-ql-outline btn-sm px-3 py-2">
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
