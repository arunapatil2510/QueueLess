import SectionHeader from '../common/SectionHeader';
import FeatureCard from './FeatureCard';
import { PLATFORM_FEATURES } from '../../data/landingData';

function FeaturesSection() {
  return (
    <section id="features" className="ql-section bg-light">
      <div className="container">
        <SectionHeader
          eyebrow="Platform Capabilities"
          title="Built for Patients, Doctors, Receptionists & Admins"
          subtitle="Every role gets focused tools designed for speed, accuracy, and transparent hospital queue operations."
        />

        <div className="row g-4">
          {PLATFORM_FEATURES.map((feature) => (
            <div key={feature.title} className="col-md-6 col-lg-4">
              <FeatureCard feature={feature} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default FeaturesSection;
