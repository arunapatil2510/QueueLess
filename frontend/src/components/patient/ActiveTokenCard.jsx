import { useState } from 'react';
import StatusBadge from '../common/StatusBadge';

function ActiveTokenCard({
  token,
  onRefresh,
  onCancel,
  isRefreshing,
  isCancelling,
}) {
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  const isWaiting = token.status === 'waiting';
  const isInConsultation = token.status === 'in_consultation';
  const isPaused = Boolean(token.department?.isQueuePaused);

  return (
    <div className="ql-card p-4 h-100 d-flex flex-column">
      <div className="d-flex justify-content-between align-items-start gap-2 pb-3 mb-3 border-bottom">
        <div>
          <span className="ql-dept-code d-inline-block mb-1">
            {token.department?.code || 'DEPT'}
          </span>
          <h5 className="fw-bold mb-0">
            {token.department?.name || 'Department'}
          </h5>
          <small className="text-muted">Date: {token.dateKey}</small>
        </div>
        <div className="d-flex flex-column align-items-end gap-1">
          <StatusBadge status={token.status} />
          {isPaused && (
            <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle">
              <i className="bi bi-pause-circle me-1" />
              Queue Paused
            </span>
          )}
        </div>
      </div>

      <div className="ql-token-pill p-3 mb-3">
        <div className="row align-items-center g-3">
          <div className="col-sm-5">
            <div className="small text-muted fw-medium">Token Number</div>
            <div
              className="display-6 fw-bold font-heading mb-0"
              style={{ color: 'var(--ql-primary-dark)' }}
            >
              {token.displayCode}
            </div>
          </div>

          <div className="col-sm-7 ql-token-divider ps-sm-3">
            <div className="d-flex justify-content-between mb-1 small">
              <span className="text-muted">Queue Position</span>
              <span className="fw-bold text-dark">
                {isInConsultation
                  ? 'In Consultation'
                  : token.queuePosition !== null
                  ? `#${token.queuePosition}`
                  : '—'}
              </span>
            </div>
            <div className="d-flex justify-content-between mb-1 small">
              <span className="text-muted">Patients Ahead</span>
              <span className="fw-bold text-dark">
                {token.patientsAhead ?? 0}
              </span>
            </div>
            <div className="d-flex justify-content-between small">
              <span className="text-muted">Estimated Wait</span>
              <span className="fw-bold text-dark">
                {isInConsultation
                  ? '0 mins'
                  : `~${token.estimatedWaitMinutes ?? 0} mins`}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="d-flex justify-content-between align-items-center small bg-light rounded-3 px-3 py-2 border mb-3">
        <span className="text-muted">
          <i className="bi bi-broadcast me-1 text-success" />
          Currently Serving
        </span>
        <span className="fw-bold text-dark">
          {token.nowServing || 'None right now'}
        </span>
      </div>

      <div className="mt-auto pt-2 d-flex flex-wrap gap-2 justify-content-between align-items-center">
        <button
          type="button"
          className="btn btn-ql-outline btn-sm px-3"
          onClick={() => onRefresh(token._id)}
          disabled={isRefreshing || isCancelling}
        >
          {isRefreshing ? (
            <>
              <span
                className="spinner-border spinner-border-sm me-1"
                role="status"
                aria-hidden="true"
              />
              Refreshing...
            </>
          ) : (
            <>
              <i className="bi bi-arrow-clockwise me-1" />
              Refresh Queue
            </>
          )}
        </button>

        {isWaiting && !confirmingCancel && (
          <button
            type="button"
            className="btn btn-outline-danger btn-sm px-3"
            onClick={() => setConfirmingCancel(true)}
            disabled={isCancelling || isRefreshing}
          >
            <i className="bi bi-x-circle me-1" />
            Cancel Token
          </button>
        )}

        {isWaiting && confirmingCancel && (
          <div className="d-flex align-items-center gap-2">
            <span className="small text-danger fw-medium">Confirm?</span>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={async () => {
                await onCancel(token._id);
                setConfirmingCancel(false);
              }}
              disabled={isCancelling}
            >
              {isCancelling ? 'Cancelling...' : 'Yes, Cancel'}
            </button>
            <button
              type="button"
              className="btn btn-light border btn-sm"
              onClick={() => setConfirmingCancel(false)}
              disabled={isCancelling}
            >
              Keep
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default ActiveTokenCard;
