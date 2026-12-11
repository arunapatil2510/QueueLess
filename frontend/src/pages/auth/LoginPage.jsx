import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../../components/common/Navbar';
import Footer from '../../components/common/Footer';
import { useAuth } from '../../context/useAuth';
import { getDashboardPath } from '../../utils/roleRoutes';
import { getApiErrorMessage } from '../../api/axios';

function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    const trimmedIdentifier = identifier.trim();
    if (!trimmedIdentifier || !password) {
      setError('Please enter your email or phone number and password.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const user = await login({
        identifier: trimmedIdentifier,
        password,
      });
      navigate(getDashboardPath(user.role), { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid credentials. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />
      <main className="flex-grow-1 d-flex align-items-center py-5">
        <div className="container container-lg">
          <div className="row justify-content-center align-items-stretch g-4">
            {/* Left Info Panel */}
            <div className="col-lg-5 d-none d-lg-flex">
              <div className="ql-auth-panel p-4 p-xl-5 d-flex flex-column justify-content-between w-100">
                <div>
                  <span className="badge rounded-pill bg-white bg-opacity-10 text-info border border-info border-opacity-25 px-3 py-2 mb-4">
                    <i className="bi bi-shield-check me-2" />
                    Unified Role Portal
                  </span>
                  <h2 className="text-white fw-bold mb-3">
                    Welcome Back to QueueLess
                  </h2>
                  <p className="text-light opacity-75 small mb-4">
                    Sign in once and we will route you straight to your
                    authorized hospital workspace.
                  </p>

                  <div className="d-flex flex-column gap-3">
                    <div className="d-flex align-items-center gap-3 p-3 rounded-4 bg-white bg-opacity-10">
                      <i className="bi bi-person-heart fs-4 text-info" />
                      <div>
                        <div className="fw-semibold small text-white">Patients</div>
                        <div className="text-light opacity-75" style={{ fontSize: '0.78rem' }}>
                          Book tokens &amp; track live wait time
                        </div>
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-3 p-3 rounded-4 bg-white bg-opacity-10">
                      <i className="bi bi-clipboard2-pulse fs-4 text-info" />
                      <div>
                        <div className="fw-semibold small text-white">
                          Doctors &amp; Receptionists
                        </div>
                        <div className="text-light opacity-75" style={{ fontSize: '0.78rem' }}>
                          Manage consultations &amp; walk-ins live
                        </div>
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-3 p-3 rounded-4 bg-white bg-opacity-10">
                      <i className="bi bi-bar-chart-line fs-4 text-info" />
                      <div>
                        <div className="fw-semibold small text-white">
                          Administrators
                        </div>
                        <div className="text-light opacity-75" style={{ fontSize: '0.78rem' }}>
                          Oversee departments, staff &amp; analytics
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-top border-light border-opacity-10 small text-light opacity-75">
                  Protected by JWT &amp; bcrypt role-based access control.
                </div>
              </div>
            </div>

            {/* Right Login Glass Card */}
            <div className="col-md-9 col-lg-6">
              <div className="ql-card-static p-4 p-sm-5 h-100 d-flex flex-column justify-content-center">
                <div className="mb-4">
                  <div className="d-flex align-items-center gap-3 mb-2">
                    <span className="ql-icon-box-solid">
                      <i className="bi bi-box-arrow-in-right" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="fw-bold mb-0">Portal Login</h2>
                      <p className="text-muted small mb-0">
                        Patient, Receptionist, Doctor &amp; Admin Sign In
                      </p>
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="alert alert-danger py-2 small rounded-3" role="alert">
                    <i className="bi bi-exclamation-circle me-2" />
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate>
                  <div className="mb-3">
                    <label
                      htmlFor="login-identifier"
                      className="form-label fw-semibold small"
                    >
                      Email or Phone Number
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-white">
                        <i className="bi bi-person text-muted" />
                      </span>
                      <input
                        id="login-identifier"
                        type="text"
                        className="form-control"
                        placeholder="Enter your email or 10-digit phone"
                        value={identifier}
                        onChange={(e) => {
                          setIdentifier(e.target.value);
                          if (error) setError('');
                        }}
                        required
                      />
                    </div>
                  </div>

                  <div className="mb-4">
                    <label
                      htmlFor="login-password"
                      className="form-label fw-semibold small"
                    >
                      Password
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-white">
                        <i className="bi bi-lock text-muted" />
                      </span>
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        className="form-control"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (error) setError('');
                        }}
                        required
                      />
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} />
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-ql-primary w-100 py-2"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          role="status"
                          aria-hidden="true"
                        />
                        Signing In...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-box-arrow-in-right me-2" />
                        Sign In to Dashboard
                      </>
                    )}
                  </button>
                </form>

                <div className="text-center mt-4 pt-3 border-top">
                  <p className="small text-muted mb-1">
                    New patient?{' '}
                    <Link to="/register" className="fw-semibold text-decoration-none">
                      Create a patient account
                    </Link>
                  </p>
                  <p className="small text-secondary mb-0" style={{ fontSize: '0.78rem' }}>
                    Staff accounts are provisioned by the Hospital Administrator.
                  </p>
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

export default LoginPage;
