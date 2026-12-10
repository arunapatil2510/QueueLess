import { useCallback, useEffect, useMemo, useState } from 'react';
import DashboardLayout from '../../components/dashboard/DashboardLayout';
import CurrentConsultationCard from '../../components/doctor/CurrentConsultationCard';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/useAuth';
import { useSocket } from '../../context/useSocket';
import {
  callNextPatientRequest,
  completeTokenRequest,
  fetchMyDepartmentQueueRequest,
  pauseDoctorQueueRequest,
  resumeDoctorQueueRequest,
  skipTokenRequest,
} from '../../api/queueApi';
import { getApiErrorMessage } from '../../api/axios';

const LIST_TABS = [
  { key: 'waiting', label: 'Waiting Queue' },
  { key: 'completed', label: 'Completed' },
  { key: 'skipped', label: 'Skipped' },
];

function DoctorDashboard() {
  const { user } = useAuth();
  const { socket, isConnected, subscribeToDepartment, unsubscribeFromDepartment } =
    useSocket();

  const [activeNavTab, setActiveNavTab] = useState('console');
  const [listFilter, setListFilter] = useState('waiting');
  const [queueSnapshot, setQueueSnapshot] = useState(null);

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadMyQueue = useCallback(async () => {
    try {
      const data = await fetchMyDepartmentQueueRequest();
      setQueueSnapshot(data);
    } catch (err) {
      setQueueSnapshot(null);
      setFeedback({
        type: 'danger',
        message: getApiErrorMessage(err, 'Failed to load assigned department queue.'),
      });
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function initDoctor() {
      try {
        const data = await fetchMyDepartmentQueueRequest();
        if (isMounted) {
          setQueueSnapshot(data);
        }
      } catch (err) {
        if (isMounted) {
          setFeedback({
            type: 'danger',
            message: getApiErrorMessage(
              err,
              'Failed to load assigned department queue.'
            ),
          });
        }
      } finally {
        if (isMounted) {
          setLoadingInitial(false);
        }
      }
    }

    initDoctor();

    return () => {
      isMounted = false;
    };
  }, []);

  const assignedDeptId = user?.department?._id || null;

  useEffect(() => {
    if (!socket || !isConnected || !assignedDeptId) return undefined;

    subscribeToDepartment(assignedDeptId);
    return () => {
      unsubscribeFromDepartment(assignedDeptId);
    };
  }, [
    socket,
    isConnected,
    assignedDeptId,
    subscribeToDepartment,
    unsubscribeFromDepartment,
  ]);

  useEffect(() => {
    if (!socket || !assignedDeptId) return undefined;

    const handleQueueUpdate = (payload) => {
      if (payload?.departmentId === assignedDeptId) {
        loadMyQueue();
      }
    };

    socket.on('queue:updated', handleQueueUpdate);
    return () => {
      socket.off('queue:updated', handleQueueUpdate);
    };
  }, [socket, assignedDeptId, loadMyQueue]);

  async function handleRefresh() {
    setRefreshing(true);
    setFeedback({ type: '', message: '' });
    await loadMyQueue();
    setRefreshing(false);
  }

  async function handleCallNext() {
    setActionLoading('call-next');
    setFeedback({ type: '', message: '' });

    try {
      const data = await callNextPatientRequest();
      setFeedback({
        type: 'success',
        message: `Called token ${data.token.displayCode} (${data.token.patient?.name}).`,
      });
      await loadMyQueue();
    } catch (err) {
      setFeedback({
        type: 'danger',
        message: getApiErrorMessage(err, 'Could not call next patient.'),
      });
      await loadMyQueue();
    } finally {
      setActionLoading('');
    }
  }

  async function handleComplete(tokenId) {
    setActionLoading(`complete-${tokenId}`);
    setFeedback({ type: '', message: '' });

    try {
      const data = await completeTokenRequest(tokenId);
      setFeedback({
        type: 'success',
        message: `Consultation for ${data.token.displayCode} marked as completed.`,
      });
      await loadMyQueue();
    } catch (err) {
      setFeedback({
        type: 'danger',
        message: getApiErrorMessage(err, 'Failed to complete consultation.'),
      });
    } finally {
      setActionLoading('');
    }
  }

  async function handleSkip(tokenId) {
    setActionLoading(`skip-${tokenId}`);
    setFeedback({ type: '', message: '' });

    try {
      const data = await skipTokenRequest(tokenId);
      setFeedback({
        type: 'warning',
        message: `Token ${data.token.displayCode} has been skipped.`,
      });
      await loadMyQueue();
    } catch (err) {
      setFeedback({
        type: 'danger',
        message: getApiErrorMessage(err, 'Failed to skip token.'),
      });
    } finally {
      setActionLoading('');
    }
  }

  async function handleTogglePause() {
    const isCurrentlyPaused = Boolean(queueSnapshot?.department?.isQueuePaused);
    setActionLoading('toggle-pause');
    setFeedback({ type: '', message: '' });

    try {
      const data = isCurrentlyPaused
        ? await resumeDoctorQueueRequest()
        : await pauseDoctorQueueRequest();

      setFeedback({
        type: 'success',
        message: data.message,
      });
      await loadMyQueue();
    } catch (err) {
      setFeedback({
        type: 'danger',
        message: getApiErrorMessage(err, 'Failed to update queue status.'),
      });
    } finally {
      setActionLoading('');
    }
  }

  const myActiveToken = useMemo(() => {
    const list = queueSnapshot?.inConsultationTokens || [];
    return (
      list.find((t) => (t.doctor?._id || t.doctor) === user?._id) || null
    );
  }, [queueSnapshot, user]);

  const stats = queueSnapshot?.stats || {
    waitingCount: 0,
    inConsultationCount: 0,
    completedCount: 0,
    skippedCount: 0,
  };

  const department = queueSnapshot?.department || user?.department || null;
  const isQueuePaused = Boolean(department?.isQueuePaused);

  const visibleListTokens = useMemo(() => {
    if (!queueSnapshot) return [];
    if (listFilter === 'waiting') return queueSnapshot.waitingQueue || [];
    if (listFilter === 'completed') return queueSnapshot.completedTokens || [];
    if (listFilter === 'skipped') return queueSnapshot.skippedTokens || [];
    return [];
  }, [queueSnapshot, listFilter]);

  const navItems = [
    {
      key: 'console',
      label: 'Consultation Console',
      icon: 'bi-clipboard2-pulse',
      badge: stats.waitingCount,
    },
  ];

  return (
    <DashboardLayout
      title="Doctor Consultation Console"
      subtitle={
        department
          ? `${department.name} (${department.code})${
              user?.specialization ? ` • ${user.specialization}` : ''
            }`
          : 'Assigned department queue management'
      }
      user={user}
      navItems={navItems}
      activeTab={activeNavTab}
      onTabChange={setActiveNavTab}
      actions={
        <div className="d-flex flex-wrap gap-2">
          {department && (
            <button
              type="button"
              className={`btn btn-sm px-3 ${
                isQueuePaused ? 'btn-ql-primary' : 'btn-outline-secondary'
              }`}
              disabled={loadingInitial || Boolean(actionLoading)}
              onClick={handleTogglePause}
            >
              {actionLoading === 'toggle-pause' ? (
                'Updating...'
              ) : isQueuePaused ? (
                <>
                  <i className="bi bi-play-circle me-1" />
                  Resume Queue
                </>
              ) : (
                <>
                  <i className="bi bi-pause-circle me-1" />
                  Pause Queue
                </>
              )}
            </button>
          )}

          <button
            type="button"
            className="btn btn-ql-outline btn-sm px-3"
            onClick={handleRefresh}
            disabled={loadingInitial || refreshing}
          >
            {refreshing ? (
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
                Refresh
              </>
            )}
          </button>
        </div>
      }
    >
      {feedback.message && (
        <div
          className={`alert alert-${feedback.type} alert-dismissible fade show py-2 small`}
          role="alert"
        >
          <i
            className={`bi ${
              feedback.type === 'success'
                ? 'bi-check-circle'
                : 'bi-exclamation-triangle'
            } me-2`}
          />
          {feedback.message}
          <button
            type="button"
            className="btn-close py-2"
            aria-label="Close"
            onClick={() => setFeedback({ type: '', message: '' })}
          />
        </div>
      )}

      {loadingInitial ? (
        <div className="ql-card p-5 text-center">
          <div
            className="spinner-border text-success mb-3"
            role="status"
            aria-label="Loading doctor console"
          />
          <p className="text-muted small mb-0">
            Loading your department queue...
          </p>
        </div>
      ) : !queueSnapshot ? (
        <div className="ql-card p-4 p-sm-5 text-center">
          <span className="ql-icon-box mx-auto mb-3">
            <i className="bi bi-hospital" aria-hidden="true" />
          </span>
          <h5 className="fw-bold mb-2">Department Queue Unavailable</h5>
          <p className="text-muted small mb-0">
            Ensure your doctor account is assigned to an active department by
            the Hospital Administrator, then click Refresh.
          </p>
        </div>
      ) : (
        <div className="d-flex flex-column gap-4">
          {/* Department Status + Quick Call Next Bar */}
          <div className="ql-card p-3 p-sm-4">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
              <div>
                <div className="d-flex align-items-center gap-2 mb-1">
                  <span className="ql-dept-code">{department.code}</span>
                  <h5 className="fw-bold mb-0">{department.name}</h5>
                  <span
                    className={`badge rounded-pill ${
                      isQueuePaused
                        ? 'bg-secondary-subtle text-secondary border'
                        : 'bg-success-subtle text-success border border-success-subtle'
                    }`}
                  >
                    {isQueuePaused ? 'Queue Paused' : 'Queue Active'}
                  </span>
                </div>
                <div className="small text-muted">
                  Doctor: <strong>{user?.name}</strong>
                  {user?.specialization ? ` (${user.specialization})` : ''} &bull;
                  Avg {department.avgConsultationMinutes} min/patient
                </div>
              </div>

              {!myActiveToken && (
                <button
                  type="button"
                  className="btn btn-ql-primary px-4"
                  disabled={
                    isQueuePaused ||
                    stats.waitingCount === 0 ||
                    Boolean(actionLoading)
                  }
                  onClick={handleCallNext}
                >
                  {actionLoading === 'call-next' ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        role="status"
                        aria-hidden="true"
                      />
                      Calling...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-megaphone me-2" />
                      Call Next Patient
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Queue Statistics */}
          <div className="row g-3">
            <div className="col-6 col-md-3">
              <div className="ql-card p-3">
                <div className="small text-muted">Waiting</div>
                <div className="fs-4 fw-bold text-warning-emphasis">
                  {stats.waitingCount}
                </div>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="ql-card p-3">
                <div className="small text-muted">In Consultation</div>
                <div className="fs-4 fw-bold text-primary">
                  {stats.inConsultationCount}
                </div>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="ql-card p-3">
                <div className="small text-muted">Completed</div>
                <div className="fs-4 fw-bold text-success">
                  {stats.completedCount}
                </div>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="ql-card p-3">
                <div className="small text-muted">Skipped</div>
                <div className="fs-4 fw-bold text-secondary">
                  {stats.skippedCount}
                </div>
              </div>
            </div>
          </div>

          {/* Prominent Current Consultation Card */}
          <CurrentConsultationCard
            activeToken={myActiveToken}
            isQueuePaused={isQueuePaused}
            waitingCount={stats.waitingCount}
            onCallNext={handleCallNext}
            onComplete={handleComplete}
            onSkip={handleSkip}
            actionLoading={actionLoading}
          />

          {/* Department Queue Lists */}
          <div className="ql-card p-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pb-3 mb-3 border-bottom">
              <div className="d-flex flex-wrap gap-2">
                {LIST_TABS.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setListFilter(tab.key)}
                    className={`btn btn-sm px-3 ${
                      listFilter === tab.key
                        ? 'btn-ql-primary'
                        : 'btn-light border text-dark'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <small className="text-muted">Date: {queueSnapshot.dateKey}</small>
            </div>

            {visibleListTokens.length === 0 ? (
              <div className="text-center py-4 text-muted small">
                No {listFilter} tokens in {department.name} today.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <thead className="table-light">
                    <tr className="small text-muted">
                      <th>Token</th>
                      <th>Patient</th>
                      <th>Source</th>
                      <th>Status</th>
                      <th>Queue / Time</th>
                      <th className="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleListTokens.map((token) => (
                      <tr key={token._id}>
                        <td className="fw-bold text-dark">
                          {token.displayCode}
                        </td>
                        <td>
                          <div className="fw-medium text-dark">
                            {token.patient?.name || 'Patient'}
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
                          {token.status === 'waiting'
                            ? `Pos #${token.queuePosition} • ~${token.estimatedWaitMinutes} mins`
                            : token.completedAt
                            ? new Date(token.completedAt).toLocaleTimeString(
                                [],
                                { hour: '2-digit', minute: '2-digit' }
                              )
                            : '—'}
                        </td>
                        <td className="text-end">
                          {token.status === 'waiting' ? (
                            <button
                              type="button"
                              className="btn btn-outline-secondary btn-sm"
                              disabled={Boolean(actionLoading)}
                              onClick={() => handleSkip(token._id)}
                            >
                              {actionLoading === `skip-${token._id}`
                                ? 'Skipping...'
                                : 'Skip'}
                            </button>
                          ) : (
                            <span className="small text-muted">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

export default DoctorDashboard;
