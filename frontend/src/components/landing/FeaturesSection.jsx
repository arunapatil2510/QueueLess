import SectionHeader from '../common/SectionHeader';
import FeatureCard from './FeatureCard';
import { PLATFORM_FEATURES } from '../../data/landingData';

function FeaturesSection() {
  return (
    <section id="features" className="ql-section">
      <div className="container-fluid container-xxl px-3 px-lg-4">
        <SectionHeader
          eyebrow="Platform Capabilities"
          title="Built for Every Hospital Role"
          subtitle="Focused tools for Patients, Receptionists, Doctors, and Administrators—all synchronized in real time."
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
