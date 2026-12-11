import { useState } from 'react';
import { generateWalkInTokenRequest } from '../../api/tokenApi';
import { getApiErrorMessage } from '../../api/axios';

function WalkInFormCard({
  departments,
  assignedDepartment,
  selectedDeptId,
  onSelectDept,
  onSuccess,
}) {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const effectiveDeptId = assignedDepartment?._id || selectedDeptId;

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  }

  function validate() {
    if (formData.name.trim().length < 2) {
      return 'Patient name must be at least 2 characters.';
    }
    if (!/^\d{10,15}$/.test(formData.phone.trim())) {
      return 'Phone number must be 10 to 15 digits.';
    }
    const trimmedEmail = formData.email.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return 'Please enter a valid email address.';
    }
    if (!effectiveDeptId) {
      return 'Please select a department.';
    }
    return '';
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationError = validate();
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
        departmentId: effectiveDeptId,
      };
      if (formData.email.trim()) {
        payload.email = formData.email.trim();
      }

      const data = await generateWalkInTokenRequest(payload);
      setFormData({ name: '', phone: '', email: '' });
      await onSuccess(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to generate walk-in token.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="ql-card-static p-4">
      <div className="d-flex align-items-center gap-2 pb-3 mb-3 border-bottom">
        <span className="ql-icon-box" style={{ width: '40px', height: '40px' }}>
          <i className="bi bi-person-plus" aria-hidden="true" />
        </span>
        <div>
          <h5 className="fw-bold mb-0">Register Walk-In Patient</h5>
          <small className="text-muted">
            Issue a queue token for an arriving patient
          </small>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger py-2 small" role="alert">
          <i className="bi bi-exclamation-circle me-2" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="row g-3">
          <div className="col-md-6">
            <label htmlFor="walkin-name" className="form-label small fw-medium">
              Patient Name <span className="text-danger">*</span>
            </label>
            <input
              id="walkin-name"
              name="name"
              type="text"
              className="form-control"
              placeholder="e.g., Priya Nair"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="walkin-phone" className="form-label small fw-medium">
              Phone Number <span className="text-danger">*</span>
            </label>
            <input
              id="walkin-phone"
              name="phone"
              type="tel"
              className="form-control"
              placeholder="10-digit mobile number"
              value={formData.phone}
              onChange={handleChange}
              required
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="walkin-email" className="form-label small fw-medium">
              Email <span className="text-muted">(Optional)</span>
            </label>
            <input
              id="walkin-email"
              name="email"
              type="email"
              className="form-control"
              placeholder="patient@example.com"
              value={formData.email}
              onChange={handleChange}
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="walkin-dept" className="form-label small fw-medium">
              Department <span className="text-danger">*</span>
            </label>
            {assignedDepartment ? (
              <input
                id="walkin-dept"
                type="text"
                className="form-control bg-light"
                value={`${assignedDepartment.name} (${assignedDepartment.code})`}
                disabled
              />
            ) : (
              <select
                id="walkin-dept"
                className="form-select"
                value={effectiveDeptId}
                onChange={(e) => onSelectDept(e.target.value)}
                required
              >
                {departments.map((dept) => (
                  <option key={dept._id} value={dept._id}>
                    {dept.name} ({dept.code})
                    {dept.isQueuePaused ? ' — Paused' : ''}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="mt-4 d-flex justify-content-end">
          <button
            type="submit"
            className="btn btn-ql-primary px-4"
            disabled={submitting || !effectiveDeptId}
          >
            {submitting ? (
              <>
                <span
                  className="spinner-border spinner-border-sm me-2"
                  role="status"
                  aria-hidden="true"
                />
                Issuing Token...
              </>
            ) : (
              <>
                <i className="bi bi-ticket-perforated me-2" />
                Generate Walk-In Token
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default WalkInFormCard;
