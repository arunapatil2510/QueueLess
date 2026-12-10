import { Link } from 'react-router-dom';

function CallToActionSection() {
  return (
    <section className="ql-section bg-white border-top">
      <div className="container">
        <div className="ql-cta-banner p-4 p-md-5">
          <div className="row align-items-center g-4">
            <div className="col-lg-8">
              <h2 className="text-white fw-bold mb-2">
                Ready to Experience QueueLess?
              </h2>
              <p className="text-light opacity-75 mb-0">
                Patients can register publicly to book virtual tokens, while
                hospital staff sign in using administrator-created credentials.
              </p>
            </div>
            <div className="col-lg-4 d-flex flex-column flex-sm-row justify-content-lg-end gap-2">
              <Link to="/register" className="btn btn-light fw-semibold px-4 py-2">
                Patient Register
              </Link>
              <Link
                to="/login"
                className="btn btn-outline-light fw-semibold px-4 py-2 text-nowrap"
              >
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
