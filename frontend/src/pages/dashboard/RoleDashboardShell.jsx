import { useNavigate } from 'react-router-dom';
import Navbar from '../../components/common/Navbar';
import Footer from '../../components/common/Footer';
import { useAuth } from '../../context/useAuth';

const ROLE_META = {
  patient: {
    title: 'Patient Portal',
    icon: 'bi-person-heart',
    description:
      'Authenticated patient session active. Virtual token booking and live queue tracking will be connected here in the next phase.',
  },
  receptionist: {
    title: 'Receptionist Desk',
    icon: 'bi-person-workspace',
    description:
      'Authenticated receptionist session active. Walk-in registration and queue desk tools will be connected here in the next phase.',
  },
  doctor: {
    title: 'Doctor Consultation Console',
    icon: 'bi-clipboard2-pulse',
    description:
      'Authenticated doctor session active. Assigned department queue controls (call next, skip, complete, pause) will be connected here in the next phase.',
  },
  admin: {
    title: 'Hospital Administrator Console',
    icon: 'bi-shield-lock',
    description:
      'Authenticated administrator session active. Department management, staff assignment, and live reports will be connected here in the next phase.',
  },
};

function RoleDashboardShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const meta = ROLE_META[user?.role] || ROLE_META.patient;

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />
      <main className="flex-grow-1 py-5">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-8">
              <div className="ql-card p-4 p-sm-5">
                <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 pb-4 mb-4 border-bottom">
                  <div className="d-flex align-items-center gap-3">
                    <span className="ql-icon-box">
                      <i className={`bi ${meta.icon}`} aria-hidden="true" />
                    </span>
                    <div>
                      <span className="badge text-bg-success text-uppercase mb-1">
                        {user?.role}
                      </span>
                      <h2 className="fw-bold mb-0">{meta.title}</h2>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm px-3 py-2"
                    onClick={handleLogout}
                  >
                    <i className="bi bi-box-arrow-right me-1" />
                    Logout
                  </button>
                </div>

                <p className="text-muted mb-4">{meta.description}</p>

                <div className="row g-3">
                  <div className="col-sm-6">
                    <div className="p-3 rounded-3 bg-light border">
                      <div className="small text-muted">Signed In As</div>
                      <div className="fw-semibold text-dark">{user?.name}</div>
                    </div>
                  </div>
                  <div className="col-sm-6">
                    <div className="p-3 rounded-3 bg-light border">
                      <div className="small text-muted">Phone</div>
                      <div className="fw-semibold text-dark">{user?.phone}</div>
                    </div>
                  </div>
                  {user?.email && (
                    <div className="col-sm-6">
                      <div className="p-3 rounded-3 bg-light border">
                        <div className="small text-muted">Email</div>
                        <div className="fw-semibold text-dark">{user.email}</div>
                      </div>
                    </div>
                  )}
                  {user?.department && (
                    <div className="col-sm-6">
                      <div className="p-3 rounded-3 bg-light border">
                        <div className="small text-muted">Assigned Department</div>
                        <div className="fw-semibold text-dark">
                          {user.department.name} ({user.department.code})
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default RoleDashboardShell;
