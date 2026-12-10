import { Link } from 'react-router-dom';

function BrandLogo({ lightText = false }) {
  return (
    <Link
      to="/"
      className="d-inline-flex align-items-center gap-2 text-decoration-none"
    >
      <span className="ql-brand-icon" aria-hidden="true">
        <i className="bi bi-hospital-fill" />
      </span>
      <span className="d-flex flex-column lh-1">
        <span
          className={`font-heading fw-bold fs-5 ${
            lightText ? 'text-white' : 'text-dark'
          }`}
        >
          Queue<span style={{ color: 'var(--ql-primary)' }}>Less</span>
        </span>
        <small
          className={lightText ? 'text-light opacity-75' : 'text-muted'}
          style={{ fontSize: '0.68rem', letterSpacing: '0.04em' }}
        >
          HOSPITAL QUEUE SYSTEM
        </small>
      </span>
    </Link>
  );
}

export default BrandLogo;
