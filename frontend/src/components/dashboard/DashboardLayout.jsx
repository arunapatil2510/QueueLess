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
    <div className="d-flex flex-column min-vh-100">
      <Navbar />

      <div className="container-fluid flex-grow-1 px-3 px-lg-4 px-xxl-5 py-4">
        <div className="row g-4 align-items-start">
          {/* Dark Navy Glass Sidebar */}
          <aside className="col-lg-4 col-xl-3">
            <div
              className="ql-sidebar p-4 sticky-lg-top"
              style={{ top: '82px' }}
            >
              <div className="d-flex align-items-center gap-3 pb-3 mb-3 border-bottom border-light border-opacity-10">
                <span className="ql-icon-box-solid flex-shrink-0">
                  <i className="bi bi-person-badge" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-grow-1">
                  <div className="fw-bold text-white fs-6 text-truncate">
                    {user?.name}
                  </div>
                  <div className="small text-light opacity-75 text-truncate">
                    {user?.phone}
                  </div>
                </div>
              </div>

              <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                <span className="badge rounded-pill bg-info bg-opacity-25 text-info border border-info border-opacity-25 text-uppercase px-3 py-1">
                  {user?.role}
                </span>
                {user?.department && (
                  <span className="badge rounded-pill bg-white bg-opacity-10 text-light border border-light border-opacity-10 px-2 py-1">
                    {user.department.code}
                  </span>
                )}
              </div>

              {user?.department && (
                <div className="small text-light opacity-75 mb-3 d-flex align-items-center gap-2">
                  <i className="bi bi-hospital text-info flex-shrink-0" />
                  <span className="text-truncate">{user.department.name}</span>
                </div>
              )}

              <nav aria-label="Dashboard navigation">
                <div className="d-flex flex-wrap flex-lg-column gap-2">
                  {navItems.map((item) => {
                    const isActive = activeTab === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => onTabChange(item.key)}
                        className={`btn ql-sidebar-btn text-start d-flex align-items-center justify-content-between gap-2 w-100-lg ${
                          isActive ? 'active' : ''
                        }`}
                      >
                        <span className="d-flex align-items-center gap-2">
                          <i className={`bi ${item.icon} flex-shrink-0`} aria-hidden="true" />
                          <span>{item.label}</span>
                        </span>
                        {item.badge !== undefined && (
                          <span
                            className={`badge rounded-pill flex-shrink-0 ${
                              isActive
                                ? 'bg-white text-dark'
                                : 'bg-white bg-opacity-10 text-light'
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

              <div className="mt-4 pt-3 border-top border-light border-opacity-10 d-none d-lg-flex align-items-center justify-content-between small">
                <span className="text-light opacity-75">Real-Time Sync</span>
                <span className="d-inline-flex align-items-center gap-2 fw-semibold">
                  <span
                    className={`ql-live-dot ${
                      isConnected ? 'bg-info' : 'bg-warning'
                    }`}
                  />
                  {isConnected ? 'Live' : 'Syncing'}
                </span>
              </div>
            </div>
          </aside>

          {/* Main Workspace */}
          <main className="col-lg-8 col-xl-9">
            <div className="ql-glass p-3 p-sm-4 mb-4">
              <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                <div>
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <h2 className="fw-bold mb-0 fs-3">{title}</h2>
                    <span
                      className={`badge rounded-pill d-inline-flex align-items-center gap-1 d-lg-none ${
                        isConnected
                          ? 'bg-success-subtle text-success border border-success-subtle'
                          : 'bg-secondary-subtle text-secondary border'
                      }`}
                    >
                      <span
                        className={`ql-live-dot ${
                          isConnected ? 'bg-success' : 'bg-secondary'
                        }`}
                      />
                      {isConnected ? 'Live' : 'Syncing'}
                    </span>
                  </div>
                  {subtitle && (
                    <p className="text-muted small mb-0">{subtitle}</p>
                  )}
                </div>
                {actions && (
                  <div className="d-flex flex-wrap gap-2">{actions}</div>
                )}
              </div>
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
