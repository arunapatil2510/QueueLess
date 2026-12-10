function SectionHeader({ eyebrow, title, subtitle, align = 'center' }) {
  const isCentered = align === 'center';

  return (
    <div
      className={`mb-5 ${isCentered ? 'text-center mx-auto' : 'text-start'}`}
      style={isCentered ? { maxWidth: '680px' } : undefined}
    >
      {eyebrow && (
        <span className="ql-eyebrow mb-3">
          <i className="bi bi-activity" aria-hidden="true" />
          {eyebrow}
        </span>
      )}
      <h2 className="fw-bold display-6 mb-3">{title}</h2>
      {subtitle && <p className="text-muted fs-6 mb-0">{subtitle}</p>}
    </div>
  );
}

export default SectionHeader;
