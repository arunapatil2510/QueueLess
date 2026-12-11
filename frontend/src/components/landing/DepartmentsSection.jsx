import SectionHeader from '../common/SectionHeader';
import DepartmentCard from './DepartmentCard';
import { HOSPITAL_DEPARTMENTS } from '../../data/landingData';

function DepartmentsSection() {
  return (
    <section id="departments" className="ql-section">
      <div className="container-fluid px-3 px-lg-4 px-xxl-5">
        <SectionHeader
          eyebrow="Hospital Departments"
          title="Five Specialized Units, Five Independent Queues"
          subtitle="Each department maintains its own daily token counter, assigned doctors, and dynamic wait-time calculation."
        />

        <div className="row g-4 justify-content-center">
          {HOSPITAL_DEPARTMENTS.map((department) => (
            <div key={department.id} className="col-12 col-sm-6 col-lg-4">
              <DepartmentCard department={department} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default DepartmentsSection;
