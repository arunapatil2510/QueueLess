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
    <div className="table-responsive">
      <table className="table align-middle mb-0">
        <thead className="table-light">
          <tr className="small text-muted">
            <th>Token</th>
            <th>Patient</th>
            <th>Source</th>
            <th>Status</th>
            <th>Queue Info</th>
            <th className="text-end">Actions</th>
          </tr>
        </thead>
        <tbody>
          {tokens.map((token) => {
            const isWaiting = token.status === 'waiting';
            const isConfirming = confirmId === token._id;
            const isCancelling = cancellingTokenId === token._id;

            return (
              <tr key={token._id}>
                <td>
                  <span className="fw-bold text-dark">{token.displayCode}</span>
                </td>
                <td>
                  <div className="fw-medium text-dark">
                    {token.patient?.name || 'Unknown'}
                  </div>
                  <div className="small text-muted">
                    {token.patient?.phone || '—'}
                  </div>
                </td>
                <td>
                  <span className="badge bg-light text-dark border text-capitalize">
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
                      {token.estimatedWaitMinutes} mins
                    </>
                  ) : token.status === 'in_consultation' ? (
                    <span>
                      {token.doctor?.name
                        ? `Dr. ${token.doctor.name}`
                        : 'In Consultation'}
                    </span>
                  ) : token.status === 'completed' ? (
                    <span>
                      {token.doctor?.name
                        ? `Served by ${token.doctor.name}`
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
                        className="btn btn-outline-danger btn-sm"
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
  );
}

export default QueueTable;
