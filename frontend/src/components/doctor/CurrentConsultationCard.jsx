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
      <div className="ql-card-static p-4 p-sm-5 text-center h-100 d-flex flex-column justify-content-center align-items-center">
        <span className="ql-icon-box-solid mb-3">
          <i className="bi bi-person-check" aria-hidden="true" />
        </span>
        <h5 className="fw-bold mb-1">Ready for Next Patient</h5>
        <p className="text-muted small mb-4" style={{ maxWidth: '360px' }}>
          {isQueuePaused
            ? 'Queue is paused. Resume to call the next patient.'
            : waitingCount === 0
            ? 'No waiting patients in the queue right now.'
            : `${waitingCount} patient${
                waitingCount === 1 ? ' is' : 's are'
              } waiting in queue.`}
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
              Calling Next...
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
      className="ql-card-static p-4 h-100 d-flex flex-column justify-content-between"
      style={{ outline: '2px solid rgba(56, 103, 232, 0.35)' }}
    >
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pb-3 mb-3 border-bottom">
        <div className="d-flex align-items-center gap-2">
          <span className="ql-eyebrow">
            <span className="ql-live-dot bg-primary" />
            Now Consulting
          </span>
          <StatusBadge status={activeToken.status} />
        </div>

        {activeToken.calledAt && (
          <small className="text-muted fw-medium">
            Called{' '}
            {new Date(activeToken.calledAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </small>
        )}
      </div>

      <div className="row align-items-center g-4 my-auto">
        <div className="col-sm-5">
          <div className="ql-token-pill p-3 text-center">
            <div className="small text-muted fw-medium">Token</div>
            <div
              className="display-5 fw-bold font-heading tabular-nums mb-0"
              style={{ color: 'var(--ql-navy)' }}
            >
              {activeToken.displayCode}
            </div>
          </div>
        </div>

        <div className="col-sm-7">
          <div className="row g-2 mb-3">
            <div className="col-12">
              <div className="small text-muted">Patient</div>
              <div className="fw-bold fs-5 text-dark">
                {activeToken.patient?.name || 'Patient'}
              </div>
            </div>
            <div className="col-6">
              <div className="small text-muted">Phone</div>
              <div className="fw-semibold small text-dark">
                {activeToken.patient?.phone || '—'}
              </div>
            </div>
            <div className="col-6">
              <div className="small text-muted">Visit</div>
              <div className="fw-semibold small text-dark">
                {activeToken.source === 'walk_in' ? 'Walk-in' : 'Online'}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="d-flex flex-wrap gap-2 pt-3 mt-3 border-top">
        <button
          type="button"
          className="btn btn-ql-primary px-4 flex-grow-1 flex-sm-grow-0"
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
          className="btn btn-ql-outline px-3"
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
              Skip
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default CurrentConsultationCard;
