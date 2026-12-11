import SectionHeader from '../common/SectionHeader';
import { HOW_IT_WORKS_STEPS } from '../../data/landingData';

const STEP_COLORS = [
  'linear-gradient(135deg, #3867E8, #42C6E8)',
  'linear-gradient(135deg, #8B72E8, #3867E8)',
  'linear-gradient(135deg, #12B8A6, #42C6E8)',
  'linear-gradient(135deg, #101B35, #3867E8)',
];

function HowItWorksSection() {
  return (
    <section id="how-it-works" className="ql-section">
      <div className="container-fluid container-xxl px-3 px-lg-4">
        <SectionHeader
          eyebrow="Simple 4-Step Flow"
          title="How QueueLess Works"
          subtitle="Built for both online patients and walk-in hospital visitors to move through outpatient care smoothly."
        />

        <div className="row g-4">
          {HOW_IT_WORKS_STEPS.map((item, idx) => (
            <div key={item.step} className="col-md-6 col-lg-3">
              <div className="ql-card h-100 p-4 d-flex flex-column">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span
                    className="d-inline-flex align-items-center justify-content-center text-white rounded-4"
                    style={{
                      width: '48px',
                      height: '48px',
                      background: STEP_COLORS[idx % STEP_COLORS.length],
                      boxShadow: '0 8px 18px rgba(16, 27, 53, 0.14)',
                    }}
                  >
                    <i className={`bi ${item.icon} fs-5`} aria-hidden="true" />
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
