import { useState } from 'react';
import StatusBadge from '../common/StatusBadge';

function QueueTable({
  tokens,
  emptyMessage,
  onCancelToken,
  cancellingTokenId,
}) {
  const [confirmId, setConfirmId] = useState(null);

  if (tokens.length === 0) {
    return (
      <div className="text-center py-4 text-muted small">{emptyMessage}</div>
    );
  }

  return (
    <>
      {/* Mobile Card List */}
      <div className="d-md-none d-flex flex-column gap-3">
        {tokens.map((token) => {
          const isWaiting = token.status === 'waiting';
          const isConfirming = confirmId === token._id;
          const isCancelling = cancellingTokenId === token._id;

          return (
            <div
              key={token._id}
              className="p-3 rounded-4 bg-white border shadow-sm"
            >
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="fw-bold text-dark tabular-nums fs-6">
                  {token.displayCode}
                </span>
                <StatusBadge status={token.status} />
              </div>

              <div className="fw-semibold text-dark">
                {token.patient?.name || 'Unknown'}
              </div>
              <div className="small text-muted mb-2">
                {token.patient?.phone || '—'} &bull;{' '}
                {token.source === 'walk_in' ? 'Walk-in' : 'Online'}
              </div>

              <div className="small text-muted mb-2">
                {isWaiting ? (
                  <>
                    Position <strong>#{token.queuePosition}</strong> &bull; Est. ~
                    {token.estimatedWaitMinutes}m
                  </>
                ) : token.status === 'in_consultation' ? (
                  token.doctor?.name
                    ? `Dr. ${token.doctor.name}`
                    : 'Consulting'
                ) : token.status === 'completed' ? (
                  token.doctor?.name
                    ? `Dr. ${token.doctor.name}`
                    : 'Completed'
                ) : null}
              </div>

              {isWaiting && (
                <div className="pt-2 border-top d-flex gap-2">
                  {isConfirming ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm flex-grow-1"
                        disabled={isCancelling}
                        onClick={async () => {
                          await onCancelToken(token._id);
                          setConfirmId(null);
                        }}
                      >
                        {isCancelling ? '...' : 'Confirm Cancel'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-light border btn-sm flex-grow-1"
                        disabled={isCancelling}
                        onClick={() => setConfirmId(null)}
                      >
                        Keep
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm w-100 rounded-3"
                      disabled={cancellingTokenId !== null}
                      onClick={() => setConfirmId(token._id)}
                    >
                      Cancel Token
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="table-responsive d-none d-md-block">
        <table className="table ql-table align-middle mb-0">
          <thead>
            <tr>
              <th>Token</th>
              <th>Patient</th>
              <th>Source</th>
              <th>Status</th>
              <th>Queue Info</th>
              <th className="text-end">Action</th>
            </tr>
          </thead>
          <tbody>
            {tokens.map((token) => {
              const isWaiting = token.status === 'waiting';
              const isConfirming = confirmId === token._id;
              const isCancelling = cancellingTokenId === token._id;

              return (
                <tr key={token._id}>
                  <td className="fw-bold text-dark tabular-nums">
                    {token.displayCode}
                  </td>
                  <td>
                    <div className="fw-semibold text-dark">
                      {token.patient?.name || 'Unknown'}
                    </div>
                    <div className="small text-muted">
                      {token.patient?.phone || '—'}
                    </div>
                  </td>
                  <td>
                    <span className="badge bg-light text-dark border">
                      {token.source === 'walk_in' ? 'Walk-in' : 'Online'}
                    </span>
                  </td>
                  <td>
                    <StatusBadge status={token.status} />
                  </td>
                  <td className="small text-muted">
                    {isWaiting ? (
                      <>
                        Pos <strong>#{token.queuePosition}</strong> &bull; ~
                        {token.estimatedWaitMinutes}m
                      </>
                    ) : token.status === 'in_consultation' ? (
                      <span>
                        {token.doctor?.name
                          ? `Dr. ${token.doctor.name}`
                          : 'Consulting'}
                      </span>
                    ) : token.status === 'completed' ? (
                      <span>
                        {token.doctor?.name
                          ? `Dr. ${token.doctor.name}`
                          : 'Completed'}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="text-end">
                    {isWaiting ? (
                      isConfirming ? (
                        <div className="d-inline-flex align-items-center gap-1">
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={isCancelling}
                            onClick={async () => {
                              await onCancelToken(token._id);
                              setConfirmId(null);
                            }}
                          >
                            {isCancelling ? '...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-light border btn-sm"
                            disabled={isCancelling}
                            onClick={() => setConfirmId(null)}
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm rounded-3"
                          disabled={cancellingTokenId !== null}
                          onClick={() => setConfirmId(token._id)}
                        >
                          Cancel
                        </button>
                      )
                    ) : (
                      <span className="small text-muted">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default QueueTable;
