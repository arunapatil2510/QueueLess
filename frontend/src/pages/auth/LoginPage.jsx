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
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-md-8 col-lg-5">
              <div className="ql-card p-4 p-sm-5">
                <div className="text-center mb-4">
                  <span className="ql-icon-box mx-auto mb-3">
                    <i className="bi bi-box-arrow-in-right" aria-hidden="true" />
                  </span>
                  <h2 className="fw-bold mb-1">QueueLess Portal Login</h2>
                  <p className="text-muted small mb-0">
                    Sign in as a Patient, Receptionist, Doctor, or Administrator
                  </p>
                </div>

                {error && (
                  <div className="alert alert-danger py-2 small" role="alert">
                    <i className="bi bi-exclamation-circle me-2" />
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate>
                  <div className="mb-3">
                    <label
                      htmlFor="login-identifier"
                      className="form-label fw-medium small"
                    >
                      Email or Phone Number
                    </label>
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

                  <div className="mb-4">
                    <label
                      htmlFor="login-password"
                      className="form-label fw-medium small"
                    >
                      Password
                    </label>
                    <div className="input-group">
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
                      'Sign In'
                    )}
                  </button>
                </form>

                <div className="text-center mt-4 pt-3 border-top">
                  <p className="small text-muted mb-0">
                    New patient?{' '}
                    <Link to="/register" className="fw-semibold text-decoration-none">
                      Create a patient account
                    </Link>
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
