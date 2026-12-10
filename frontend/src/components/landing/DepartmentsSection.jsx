import SectionHeader from '../common/SectionHeader';
import DepartmentCard from './DepartmentCard';
import { HOSPITAL_DEPARTMENTS } from '../../data/landingData';

function DepartmentsSection() {
  return (
    <section id="departments" className="ql-section bg-white border-top border-bottom">
      <div className="container">
        <SectionHeader
          eyebrow="Hospital Departments"
          title="Five Specialized Departments, Five Independent Queues"
          subtitle="Every department maintains its own token sequence, assigned doctors, and dynamic wait-time calculation."
        />

        <div className="row g-4 justify-content-center">
          {HOSPITAL_DEPARTMENTS.map((department) => (
            <div key={department.id} className="col-md-6 col-lg-4">
              <DepartmentCard department={department} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default DepartmentsSection;
