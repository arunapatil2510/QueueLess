import Navbar from '../common/Navbar';
import Footer from '../common/Footer';
import { useSocket } from '../../context/useSocket';

function DashboardLayout({
  title,
  subtitle,
  user,
  navItems,
  activeTab,
  onTabChange,
  actions,
  children,
}) {
  const { isConnected } = useSocket();
  return (
    <div className="d-flex flex-column min-vh-100 bg-light">
      <Navbar />

      <div className="container-fluid container-xl flex-grow-1 py-4">
        <div className="row g-4">
          {/* Sidebar */}
          <aside className="col-lg-3">
            <div className="ql-card p-3 p-lg-4 sticky-lg-top" style={{ top: '84px' }}>
              <div className="d-flex align-items-center gap-3 pb-3 mb-3 border-bottom">
                <span className="ql-icon-box flex-shrink-0">
                  <i className="bi bi-person-circle" aria-hidden="true" />
                </span>
                <div className="overflow-hidden">
                  <div className="fw-bold text-dark text-truncate">
                    {user?.name}
                  </div>
                  <div className="small text-muted text-truncate">
                    {user?.phone}
                  </div>
                  <span className="badge bg-success-subtle text-success border border-success-subtle text-uppercase mt-1">
                    {user?.role}
                  </span>
                </div>
              </div>

              {user?.email && (
                <div className="small text-muted mb-2 text-truncate">
                  <i className="bi bi-envelope me-2" aria-hidden="true" />
                  {user.email}
                </div>
              )}

              {user?.department && (
                <div className="small text-muted mb-3 text-truncate">
                  <i className="bi bi-hospital me-2" aria-hidden="true" />
                  {user.department.name} ({user.department.code})
                </div>
              )}

              <nav aria-label="Dashboard navigation">
                <div className="nav flex-row flex-lg-column gap-2">
                  {navItems.map((item) => {
                    const isActive = activeTab === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => onTabChange(item.key)}
                        className={`btn text-start d-flex align-items-center justify-content-between px-3 py-2 rounded-3 ${
                          isActive
                            ? 'btn-ql-primary'
                            : 'btn-light text-dark border'
                        }`}
                      >
                        <span>
                          <i className={`bi ${item.icon} me-2`} aria-hidden="true" />
                          {item.label}
                        </span>
                        {item.badge !== undefined && (
                          <span
                            className={`badge rounded-pill ${
                              isActive ? 'bg-white text-dark' : 'bg-secondary-subtle text-dark'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </nav>
            </div>
          </aside>

          {/* Main Content */}
          <main className="col-lg-9">
            <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
              <div>
                <div className="d-flex align-items-center gap-2 mb-1">
                  <h2 className="fw-bold mb-0">{title}</h2>
                  <span
                    className={`badge rounded-pill ${
                      isConnected
                        ? 'bg-success-subtle text-success border border-success-subtle'
                        : 'bg-secondary-subtle text-secondary border'
                    }`}
                  >
                    <i
                      className="bi bi-circle-fill me-1"
                      style={{ fontSize: '0.45rem' }}
                    />
                    {isConnected ? 'Live' : 'Connecting'}
                  </span>
                </div>
                {subtitle && <p className="text-muted small mb-0">{subtitle}</p>}
              </div>
              {actions && <div className="d-flex gap-2">{actions}</div>}
            </div>

            {children}
          </main>
        </div>
      </div>

      <Footer />
    </div>
  );
}

export default DashboardLayout;
