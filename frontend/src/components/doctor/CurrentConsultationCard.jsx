import StatusBadge from '../common/StatusBadge';

function CurrentConsultationCard({
  activeToken,
  isQueuePaused,
  waitingCount,
  onCallNext,
  onComplete,
  onSkip,
  actionLoading,
}) {
  const isCalling = actionLoading === 'call-next';
  const isCompleting = actionLoading === `complete-${activeToken?._id}`;
  const isSkipping = actionLoading === `skip-${activeToken?._id}`;
  const isBusy = Boolean(actionLoading);

  if (!activeToken) {
    return (
      <div className="ql-card p-4 p-sm-5 text-center border-2">
        <span className="ql-icon-box mx-auto mb-3">
          <i className="bi bi-person-check" aria-hidden="true" />
        </span>
        <h5 className="fw-bold mb-1">No Patient Currently in Consultation</h5>
        <p className="text-muted small mb-4">
          {isQueuePaused
            ? 'Your department queue is currently paused. Resume the queue to call the next waiting patient.'
            : waitingCount === 0
            ? 'There are no waiting patients in the queue right now.'
            : `${waitingCount} patient${
                waitingCount === 1 ? ' is' : 's are'
              } waiting in the queue.`}
        </p>

        <button
          type="button"
          className="btn btn-ql-primary px-4 py-2"
          disabled={isQueuePaused || waitingCount === 0 || isBusy}
          onClick={onCallNext}
        >
          {isCalling ? (
            <>
              <span
                className="spinner-border spinner-border-sm me-2"
                role="status"
                aria-hidden="true"
              />
              Calling Next Patient...
            </>
          ) : (
            <>
              <i className="bi bi-megaphone me-2" />
              Call Next Patient
            </>
          )}
        </button>
      </div>
    );
  }

  return (
    <div
      className="ql-card p-4"
      style={{ borderColor: 'rgba(13, 148, 136, 0.45)' }}
    >
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pb-3 mb-3 border-bottom">
        <div className="d-flex align-items-center gap-2">
          <span className="ql-eyebrow">
            <i className="bi bi-broadcast" aria-hidden="true" />
            Now Consulting
          </span>
          <StatusBadge status={activeToken.status} />
        </div>

        {activeToken.calledAt && (
          <small className="text-muted">
            Called at{' '}
            {new Date(activeToken.calledAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </small>
        )}
      </div>

      <div className="row align-items-center g-4">
        <div className="col-md-4">
          <div className="ql-token-pill p-3 text-center">
            <div className="small text-muted fw-medium">Token Number</div>
            <div
              className="display-5 fw-bold font-heading mb-0"
              style={{ color: 'var(--ql-primary-dark)' }}
            >
              {activeToken.displayCode}
            </div>
          </div>
        </div>

        <div className="col-md-8">
          <div className="row g-2 mb-3">
            <div className="col-sm-6">
              <div className="small text-muted">Patient Name</div>
              <div className="fw-bold fs-5 text-dark">
                {activeToken.patient?.name || 'Patient'}
              </div>
            </div>
            <div className="col-sm-6">
              <div className="small text-muted">Phone Number</div>
              <div className="fw-semibold text-dark">
                {activeToken.patient?.phone || '—'}
              </div>
            </div>
            <div className="col-sm-6">
              <div className="small text-muted">Visit Type</div>
              <div className="fw-medium text-dark text-capitalize">
                {activeToken.source === 'walk_in' ? 'Walk-in' : 'Online'}
              </div>
            </div>
          </div>

          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-ql-primary px-4"
              disabled={isBusy}
              onClick={() => onComplete(activeToken._id)}
            >
              {isCompleting ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    role="status"
                    aria-hidden="true"
                  />
                  Completing...
                </>
              ) : (
                <>
                  <i className="bi bi-check2-circle me-2" />
                  Complete Consultation
                </>
              )}
            </button>

            <button
              type="button"
              className="btn btn-outline-secondary px-3"
              disabled={isBusy}
              onClick={() => onSkip(activeToken._id)}
            >
              {isSkipping ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    role="status"
                    aria-hidden="true"
                  />
                  Skipping...
                </>
              ) : (
                <>
                  <i className="bi bi-skip-forward me-2" />
                  Skip Patient
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CurrentConsultationCard;
