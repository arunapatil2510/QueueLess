function FeatureCard({ feature }) {
  const { title, description, icon } = feature;

  return (
    <div className="ql-service-card h-100 p-4">
      <div className="ql-service-icon mb-3">
        <i className={`bi ${icon}`} aria-hidden="true" />
      </div>
      <h5 className="fw-bold mb-2">{title}</h5>
      <p className="text-muted small mb-0">{description}</p>
    </div>
  );
}

export default FeatureCard;
