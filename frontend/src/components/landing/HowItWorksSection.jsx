import SectionHeader from '../common/SectionHeader';
import { HOW_IT_WORKS_STEPS } from '../../data/landingData';

function HowItWorksSection() {
  return (
    <section id="how-it-works" className="ql-section bg-light">
      <div className="container">
        <SectionHeader
          eyebrow="Simple Workflow"
          title="How QueueLess Works"
          subtitle="Designed for both online patients and walk-in hospital visitors to move through consultations smoothly without crowding."
        />

        <div className="row g-4">
          {HOW_IT_WORKS_STEPS.map((item) => (
            <div key={item.step} className="col-md-6 col-lg-3">
              <div className="ql-card h-100 p-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="ql-icon-box">
                    <i className={`bi ${item.icon}`} aria-hidden="true" />
                  </span>
                  <span className="ql-step-badge">{item.step}</span>
                </div>
                <h5 className="fw-bold mb-2">{item.title}</h5>
                <p className="text-muted small mb-0">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default HowItWorksSection;
