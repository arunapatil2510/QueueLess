import { Link } from 'react-router-dom';

function CallToActionSection() {
  return (
    <section className="ql-section pt-2">
      <div className="container-fluid container-xxl px-3 px-lg-4">
        <div className="ql-cta-banner p-4 p-md-5">
          <div className="row align-items-center g-4">
            <div className="col-lg-7">
              <span className="badge rounded-pill bg-white bg-opacity-10 text-info border border-info border-opacity-25 mb-3 px-3 py-2">
                <i className="bi bi-lightning-charge me-1" />
                Ready in Seconds
              </span>
              <h2 className="text-white fw-bold mb-2">
                Ready to Experience QueueLess?
              </h2>
              <p className="text-light opacity-75 mb-0">
                Patients register publicly to generate virtual tokens, while
                hospital staff and administrators sign in using their issued
                credentials.
              </p>
            </div>
            <div className="col-lg-5 d-flex flex-column flex-sm-row justify-content-lg-end gap-3">
              <Link
                to="/register"
                className="btn btn-light fw-semibold px-4 py-2 rounded-3"
              >
                <i className="bi bi-person-plus me-2 text-primary" />
                Patient Register
              </Link>
              <Link
                to="/login"
                className="btn btn-outline-light fw-semibold px-4 py-2 rounded-3 text-nowrap"
              >
                <i className="bi bi-box-arrow-in-right me-2" />
                Patient &amp; Staff Login
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CallToActionSection;
