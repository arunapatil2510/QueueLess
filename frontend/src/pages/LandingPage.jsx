import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import HeroSection from '../components/landing/HeroSection';
import FeaturesSection from '../components/landing/FeaturesSection';
import DepartmentsSection from '../components/landing/DepartmentsSection';
import MeetDoctorsSection from '../components/landing/MeetDoctorsSection';
import HowItWorksSection from '../components/landing/HowItWorksSection';
import CallToActionSection from '../components/landing/CallToActionSection';

function LandingPage() {
  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />
      <main className="flex-grow-1">
        <HeroSection />
        <FeaturesSection />
        <DepartmentsSection />
        <MeetDoctorsSection />
        <HowItWorksSection />
        <CallToActionSection />
      </main>
      <Footer />
    </div>
  );
}

export default LandingPage;
