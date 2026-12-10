import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import HeroSection from '../components/landing/HeroSection';
import HowItWorksSection from '../components/landing/HowItWorksSection';
import DepartmentsSection from '../components/landing/DepartmentsSection';
import FeaturesSection from '../components/landing/FeaturesSection';
import CallToActionSection from '../components/landing/CallToActionSection';

function LandingPage() {
  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />
      <main className="flex-grow-1">
        <HeroSection />
        <HowItWorksSection />
        <DepartmentsSection />
        <FeaturesSection />
        <CallToActionSection />
      </main>
      <Footer />
    </div>
  );
}

export default LandingPage;
