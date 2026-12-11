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

  const ahead = token.patientsAhead ?? 0;
  const progressPct = isInConsultation
    ? 100
    : Math.max(12, Math.round((1 / (ahead + 1)) * 100));

  return (
    <div
      className="ql-card p-4 h-100 d-flex flex-column"
      style={
        isInConsultation
          ? { outline: '2px solid rgba(18, 184, 166, 0.55)' }
          : undefined
      }
    >
      <div className="d-flex justify-content-between align-items-start gap-2 pb-3 mb-3 border-bottom">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <span className="ql-dept-code">
              {token.department?.code || 'DEPT'}
            </span>
            <h5 className="fw-bold mb-0">
              {token.department?.name || 'Department'}
            </h5>
          </div>
          <small className="text-muted">Date: {token.dateKey}</small>
        </div>

        <div className="d-flex flex-column align-items-end gap-1">
          <StatusBadge status={token.status} />
          {isPaused && (
            <span className="badge rounded-pill bg-secondary-subtle text-secondary border">
              <i className="bi bi-pause-circle me-1" />
              Paused
            </span>
          )}
        </div>
      </div>

      {/* Token & Progress Pill */}
      <div className="ql-token-pill p-3 mb-3">
        <div className="row align-items-center g-3">
          <div className="col-sm-5">
            <div className="small text-muted fw-medium">Token</div>
            <div
              className="display-6 fw-bold font-heading tabular-nums mb-0"
              style={{ color: 'var(--ql-navy)' }}
            >
              {token.displayCode}
            </div>
          </div>

          <div className="col-sm-7 ql-token-divider ps-sm-3">
            <div className="d-flex justify-content-between align-items-center small mb-1">
              <span className="text-muted">Queue Progress</span>
              <span className="fw-bold text-primary">
                {isInConsultation
                  ? 'Your Turn!'
                  : token.queuePosition !== null
                  ? `Pos #${token.queuePosition}`
                  : '—'}
              </span>
            </div>
            <div className="progress mb-2" style={{ height: '8px' }}>
              <div
                className="progress-bar"
                role="progressbar"
                style={{
                  width: `${progressPct}%`,
                  background: 'var(--ql-gradient-brand)',
                }}
                aria-valuenow={progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
              />
            </div>
            <div className="d-flex justify-content-between small text-muted">
              <span>Ahead: {ahead}</span>
              <span className="fw-semibold text-dark">
                {isInConsultation
                  ? '0 mins'
                  : `~${token.estimatedWaitMinutes ?? 0} mins`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Now Serving Strip */}
      <div className="d-flex justify-content-between align-items-center small bg-white rounded-3 px-3 py-2 border mb-3">
        <span className="text-muted d-inline-flex align-items-center gap-2">
          <span className="ql-live-dot bg-success" />
          Now Serving
        </span>
        <span className="fw-bold text-primary tabular-nums">
          {token.nowServing || 'Waiting for Doctor'}
        </span>
      </div>

      {/* Actions */}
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
              Syncing...
            </>
          ) : (
            <>
              <i className="bi bi-arrow-clockwise me-1" />
              Refresh
            </>
          )}
        </button>

        {isWaiting && !confirmingCancel && (
          <button
            type="button"
            className="btn btn-outline-danger btn-sm px-3 rounded-3"
            onClick={() => setConfirmingCancel(true)}
            disabled={isCancelling || isRefreshing}
          >
            <i className="bi bi-x-circle me-1" />
            Cancel
          </button>
        )}

        {isWaiting && confirmingCancel && (
          <div className="d-flex align-items-center gap-1">
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={async () => {
                await onCancel(token._id);
                setConfirmingCancel(false);
              }}
              disabled={isCancelling}
            >
              {isCancelling ? '...' : 'Confirm Cancel'}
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
