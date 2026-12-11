import { useEffect, useState } from 'react';
import { fetchPublicDoctors } from '../../api/doctorApi';
import { resolveMediaUrl } from '../../api/axios';

function MeetDoctorsSection() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadDoctors() {
      try {
        const data = await fetchPublicDoctors();
        if (isMounted) {
          setDoctors(data.doctors || []);
        }
      } catch {
        if (isMounted) {
          setDoctors([]);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadDoctors();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section id="doctors" className="ql-section ql-doctors-section">
      <div className="container-fluid px-3 px-lg-4 px-xxl-5">
        <div className="text-center mx-auto mb-5" style={{ maxWidth: '680px' }}>
          <span className="badge rounded-pill bg-white bg-opacity-15 text-white border border-white border-opacity-25 px-3 py-2 mb-3">
            <i className="bi bi-people-fill me-2" aria-hidden="true" />
            Medical Specialists
          </span>
          <h2 className="text-white fw-bold display-6 mb-3">
            Meet Our Doctors
          </h2>
          <p className="text-light opacity-75 mb-0">
            Hospital specialists registered by our Administration team across
            active outpatient departments.
          </p>
        </div>

        {loading ? (
          <div className="text-center py-4">
            <div
              className="spinner-border text-light"
              role="status"
              aria-label="Loading doctors"
            />
          </div>
        ) : doctors.length === 0 ? (
          <div
            className="mx-auto text-center p-4 p-sm-5 rounded-4 bg-white bg-opacity-10 border border-white border-opacity-25"
            style={{ maxWidth: '580px' }}
          >
            <i className="bi bi-clipboard2-pulse fs-1 text-white opacity-75 d-block mb-3" />
            <h5 className="text-white fw-bold mb-2">
              No Doctor Profiles Published Yet
            </h5>
            <p className="text-light opacity-75 small mb-0">
              Doctors created in the Hospital Admin Portal will automatically
              appear here with their specialization, qualification, and
              experience.
            </p>
          </div>
        ) : (
          <div className="row g-4 justify-content-center">
            {doctors.map((doc) => {
              const imgSrc = resolveMediaUrl(doc.profileImage);

              return (
                <div key={doc._id} className="col-sm-6 col-lg-3">
                  <div className="ql-doctor-card h-100 p-4 text-center d-flex flex-column align-items-center">
                    {imgSrc ? (
                      <img
                        src={imgSrc}
                        alt={doc.name}
                        className="ql-doctor-avatar mb-3"
                      />
                    ) : (
                      <div
                        className="ql-doctor-avatar mb-3 d-flex align-items-center justify-content-center bg-light text-primary fw-bold fs-3"
                        aria-hidden="true"
                      >
                        {doc.name?.charAt(0)?.toUpperCase() || 'D'}
                      </div>
                    )}

                    {doc.department && (
                      <span className="ql-dept-code mb-2">
                        {doc.department.name} ({doc.department.code})
                      </span>
                    )}

                    <h5 className="fw-bold mb-1 text-dark">{doc.name}</h5>

                    {doc.specialization && (
                      <div
                        className="fw-semibold small mb-1"
                        style={{ color: '#6d4aff' }}
                      >
                        {doc.specialization}
                      </div>
                    )}

                    {doc.qualification && (
                      <div className="small text-muted mb-1">
                        {doc.qualification}
                      </div>
                    )}

                    <div className="small fw-medium text-dark mb-2">
                      {doc.experienceYears ?? 0}{' '}
                      {doc.experienceYears === 1 ? 'Year' : 'Years'} Experience
                    </div>

                    {doc.bio && (
                      <p className="small text-muted mb-2">{doc.bio}</p>
                    )}

                    {doc.availability && (
                      <div className="small text-secondary mt-auto pt-2 border-top w-100">
                        <i className="bi bi-calendar-check me-1 text-primary" />
                        {doc.availability}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default MeetDoctorsSection;
