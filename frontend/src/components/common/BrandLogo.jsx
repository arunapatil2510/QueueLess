import { Link } from 'react-router-dom';

function BrandLogo({ lightText = false }) {
  return (
    <Link
      to="/"
      className="d-inline-flex align-items-center gap-2 text-decoration-none"
    >
      <span className="ql-brand-icon" aria-hidden="true">
        <i className="bi bi-heart-pulse-fill" />
      </span>
      <span className="d-flex flex-column lh-1">
        <span
          className={`font-heading fw-bold fs-5 ${
            lightText ? 'text-white' : 'text-dark'
          }`}
        >
          Queue
          <span
            style={{
              background: 'var(--ql-gradient-brand)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Less
          </span>
        </span>
        <small
          className={lightText ? 'text-light opacity-75' : 'text-muted'}
          style={{ fontSize: '0.66rem', letterSpacing: '0.06em' }}
        >
          SMART HOSPITAL QUEUE
        </small>
      </span>
    </Link>
  );
}

export default BrandLogo;
