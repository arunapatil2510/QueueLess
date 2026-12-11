import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../../components/common/Navbar';
import Footer from '../../components/common/Footer';
import { useAuth } from '../../context/useAuth';
import { getApiErrorMessage } from '../../api/axios';

function RegisterPage() {
  const { registerPatient } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  }

  function validateForm() {
    const trimmedName = formData.name.trim();
    const trimmedPhone = formData.phone.trim();
    const trimmedEmail = formData.email.trim();

    if (trimmedName.length < 2) {
      return 'Full name must be at least 2 characters.';
    }
    if (!/^\d{10,15}$/.test(trimmedPhone)) {
      return 'Phone number must be 10 to 15 digits.';
    }
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return 'Please enter a valid email address.';
    }
    if (formData.password.length < 6) {
      return 'Password must be at least 6 characters.';
    }
    if (formData.password !== formData.confirmPassword) {
      return 'Passwords do not match.';
    }
    return '';
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const payload = {
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        password: formData.password,
      };
      if (formData.email.trim()) {
        payload.email = formData.email.trim();
      }

      await registerPatient(payload);
      navigate('/patient', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed. Please try again.'));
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
            {/* Left Benefits Panel */}
            <div className="col-lg-5 d-none d-lg-flex">
              <div className="ql-auth-panel p-4 p-xl-5 d-flex flex-column justify-content-between w-100">
                <div>
                  <span className="badge rounded-pill bg-white bg-opacity-10 text-info border border-info border-opacity-25 px-3 py-2 mb-4">
                    <i className="bi bi-ticket-perforated me-2" />
                    Patient Self-Service
                  </span>
                  <h2 className="text-white fw-bold mb-3">
                    Skip the Physical Waiting Line
                  </h2>
                  <p className="text-light opacity-75 small mb-4">
                    Create your patient account to generate virtual tokens
                    across five specialized hospital departments.
                  </p>

                  <div className="d-flex flex-column gap-3">
                    <div className="d-flex align-items-center gap-3 p-3 rounded-4 bg-white bg-opacity-10">
                      <i className="bi bi-hospital fs-4 text-info" />
                      <div>
                        <div className="fw-semibold small text-white">
                          5 Independent Queues
                        </div>
                        <div className="text-light opacity-75" style={{ fontSize: '0.78rem' }}>
                          GM, Dermatology, Orthopaedics, Paediatrics &amp; Dental
                        </div>
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-3 p-3 rounded-4 bg-white bg-opacity-10">
                      <i className="bi bi-clock-history fs-4 text-info" />
                      <div>
                        <div className="fw-semibold small text-white">
                          Dynamic Wait Estimates
                        </div>
                        <div className="text-light opacity-75" style={{ fontSize: '0.78rem' }}>
                          Live position updates as doctors consult
                        </div>
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-3 p-3 rounded-4 bg-white bg-opacity-10">
                      <i className="bi bi-shield-check fs-4 text-info" />
                      <div>
                        <div className="fw-semibold small text-white">
                          Instant Token Cancellation
                        </div>
                        <div className="text-light opacity-75" style={{ fontSize: '0.78rem' }}>
                          Cancel waiting tokens anytime from your portal
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-top border-light border-opacity-10 small text-light opacity-75">
                  Staff member?{' '}
                  <Link to="/login" className="text-info fw-semibold text-decoration-none">
                    Sign in at Staff Login
                  </Link>
                </div>
              </div>
            </div>

            {/* Right Registration Glass Card */}
            <div className="col-md-9 col-lg-6">
              <div className="ql-card-static p-4 p-sm-5 h-100 d-flex flex-column justify-content-center">
                <div className="d-flex align-items-center gap-3 mb-4">
                  <span className="ql-icon-box-solid">
                    <i className="bi bi-person-plus" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="fw-bold mb-0">Patient Registration</h2>
                    <p className="text-muted small mb-0">
                      Create your QueueLess patient account
                    </p>
                  </div>
                </div>

                {error && (
                  <div className="alert alert-danger py-2 small rounded-3" role="alert">
                    <i className="bi bi-exclamation-circle me-2" />
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate>
                  <div className="row g-3">
                    <div className="col-sm-6">
                      <label htmlFor="reg-name" className="form-label fw-semibold small">
                        Full Name <span className="text-danger">*</span>
                      </label>
                      <input
                        id="reg-name"
                        name="name"
                        type="text"
                        className="form-control"
                        placeholder="e.g., Aarav Sharma"
                        value={formData.name}
                        onChange={handleChange}
                        required
                      />
                    </div>

                    <div className="col-sm-6">
                      <label htmlFor="reg-phone" className="form-label fw-semibold small">
                        Phone Number <span className="text-danger">*</span>
                      </label>
                      <input
                        id="reg-phone"
                        name="phone"
                        type="tel"
                        className="form-control"
                        placeholder="10-digit mobile"
                        value={formData.phone}
                        onChange={handleChange}
                        required
                      />
                    </div>

                    <div className="col-12">
                      <label htmlFor="reg-email" className="form-label fw-semibold small">
                        Email Address <span className="text-muted">(Optional)</span>
                      </label>
                      <input
                        id="reg-email"
                        name="email"
                        type="email"
                        className="form-control"
                        placeholder="you@example.com"
                        value={formData.email}
                        onChange={handleChange}
                      />
                    </div>

                    <div className="col-sm-6">
                      <label htmlFor="reg-password" className="form-label fw-semibold small">
                        Password <span className="text-danger">*</span>
                      </label>
                      <div className="input-group">
                        <input
                          id="reg-password"
                          name="password"
                          type={showPassword ? 'text' : 'password'}
                          className="form-control"
                          placeholder="Min 6 chars"
                          value={formData.password}
                          onChange={handleChange}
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

                    <div className="col-sm-6">
                      <label htmlFor="reg-confirm" className="form-label fw-semibold small">
                        Confirm Password <span className="text-danger">*</span>
                      </label>
                      <input
                        id="reg-confirm"
                        name="confirmPassword"
                        type={showPassword ? 'text' : 'password'}
                        className="form-control"
                        placeholder="Re-enter password"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-ql-primary w-100 py-2 mt-4"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          role="status"
                          aria-hidden="true"
                        />
                        Creating Account...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-check2-circle me-2" />
                        Register as Patient
                      </>
                    )}
                  </button>
                </form>

                <div className="text-center mt-4 pt-3 border-top">
                  <p className="small text-muted mb-1">
                    Already registered?{' '}
                    <Link to="/login" className="fw-semibold text-decoration-none">
                      Sign in here
                    </Link>
                  </p>
                  <p className="small text-secondary mb-0" style={{ fontSize: '0.78rem' }}>
                    Hospital staff (Doctor, Receptionist, or Admin)?{' '}
                    <Link to="/login" className="fw-semibold text-decoration-none">
                      Go to Staff Login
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

export default RegisterPage;
