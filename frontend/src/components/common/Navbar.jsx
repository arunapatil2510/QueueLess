import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import BrandLogo from './BrandLogo';
import { useAuth } from '../../context/useAuth';
import { getDashboardPath } from '../../utils/roleRoutes';

function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() {
    setMenuOpen(false);
  }

  function handleLogout() {
    closeMenu();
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
          <div onClick={closeMenu}>
            <BrandLogo />
          </div>

          <button
            className="navbar-toggler border-0 shadow-none p-2"
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-controls="mainNavbar"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          >
            <i
              className={`bi ${menuOpen ? 'bi-x-lg' : 'bi-list'} fs-3 text-dark`}
              aria-hidden="true"
            />
          </button>

          <div
            className={`collapse navbar-collapse ${menuOpen ? 'show' : ''}`}
            id="mainNavbar"
          >
            <ul className="navbar-nav mx-auto mb-3 mb-lg-0 gap-1 gap-lg-2 pt-3 pt-lg-0">
              <li className="nav-item">
                <a
                  className="nav-link ql-nav-link"
                  href="/#how-it-works"
                  onClick={closeMenu}
                >
                  <i className="bi bi-signpost-2 me-1 opacity-75" />
                  How It Works
                </a>
              </li>
              <li className="nav-item">
                <a
                  className="nav-link ql-nav-link"
                  href="/#departments"
                  onClick={closeMenu}
                >
                  <i className="bi bi-hospital me-1 opacity-75" />
                  Departments
                </a>
              </li>
              <li className="nav-item">
                <a
                  className="nav-link ql-nav-link"
                  href="/#features"
                  onClick={closeMenu}
                >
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
                    onClick={closeMenu}
                  >
                    <i className="bi bi-shield-lock me-1 opacity-75" />
                    Staff Login
                  </Link>
                </li>
              )}
            </ul>

            {isAuthenticated && user ? (
              <div className="d-flex flex-column flex-lg-row align-items-stretch align-items-lg-center gap-2 pb-3 pb-lg-0">
                <span className="badge rounded-pill bg-white border text-dark px-3 py-2 shadow-sm text-truncate">
                  <i className="bi bi-person-circle me-1 text-primary" />
                  {user.name}{' '}
                  <span className="text-uppercase text-muted ms-1">
                    ({user.role})
                  </span>
                </span>
                <Link
                  to={getDashboardPath(user.role)}
                  onClick={closeMenu}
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
              <div className="d-flex flex-column flex-sm-row gap-2 pb-3 pb-lg-0">
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="btn btn-ql-outline btn-sm px-3 py-2 text-center"
                >
                  <i className="bi bi-box-arrow-in-right me-1" />
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={closeMenu}
                  className="btn btn-ql-primary btn-sm px-3 py-2 text-center"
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
