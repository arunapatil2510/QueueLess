import SectionHeader from '../common/SectionHeader';
import FeatureCard from './FeatureCard';
import { PLATFORM_FEATURES } from '../../data/landingData';

function FeaturesSection() {
  return (
    <section id="features" className="ql-section ql-services-section">
      <div className="container-fluid px-3 px-lg-4 px-xxl-5">
        <SectionHeader
          eyebrow="Our Services"
          title="Smart Queue Services for Modern Hospitals"
          subtitle="Everything patients and hospital teams need for fast check-ins, live queue visibility, and smooth consultations."
        />

        <div className="row g-4">
          {PLATFORM_FEATURES.map((feature) => (
            <div key={feature.title} className="col-12 col-sm-6 col-lg-4">
              <FeatureCard feature={feature} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default FeaturesSection;
