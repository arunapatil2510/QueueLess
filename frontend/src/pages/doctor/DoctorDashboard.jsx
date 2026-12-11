import { useCallback, useEffect, useMemo, useState } from 'react';
import DashboardLayout from '../../components/dashboard/DashboardLayout';
import StatWidget from '../../components/dashboard/StatWidget';
import QueueBreakdownChart from '../../components/dashboard/QueueBreakdownChart';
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
        message: `Consultation for ${data.token.displayCode} completed.`,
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
        message: `Token ${data.token.displayCode} skipped.`,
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
      title="Doctor Console"
      subtitle={
        department
          ? `${department.name} (${department.code})${
              user?.specialization ? ` • ${user.specialization}` : ''
            }`
          : 'Assigned department queue'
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
                isQueuePaused ? 'btn-ql-primary' : 'btn-ql-outline'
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
                Syncing...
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
          className={`alert alert-${feedback.type} alert-dismissible fade show py-2 small rounded-3`}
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
        <div className="ql-card-static p-5 text-center">
          <div
            className="spinner-border text-primary mb-3"
            role="status"
            aria-label="Loading doctor console"
          />
          <p className="text-muted small mb-0">
            Loading your department queue...
          </p>
        </div>
      ) : !queueSnapshot ? (
        <div className="ql-card-static p-4 p-sm-5 text-center">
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
          {/* 4 Compact Stat Widgets */}
          <div className="row g-3">
            <div className="col-12 col-sm-6 col-xl-3">
              <StatWidget
                label="Waiting"
                value={stats.waitingCount}
                icon="bi-hourglass-split"
                accent="amber"
              />
            </div>
            <div className="col-12 col-sm-6 col-xl-3">
              <StatWidget
                label="In Consultation"
                value={stats.inConsultationCount}
                icon="bi-person-video2"
                accent="blue"
              />
            </div>
            <div className="col-12 col-sm-6 col-xl-3">
              <StatWidget
                label="Completed"
                value={stats.completedCount}
                icon="bi-check2-circle"
                accent="teal"
              />
            </div>
            <div className="col-12 col-sm-6 col-xl-3">
              <StatWidget
                label="Skipped"
                value={stats.skippedCount}
                icon="bi-skip-forward"
                accent="violet"
              />
            </div>
          </div>

          {/* 2-Column Consultation Card + Department Analytics */}
          <div className="row g-3 align-items-stretch">
            <div className="col-xl-7">
              <CurrentConsultationCard
                activeToken={myActiveToken}
                isQueuePaused={isQueuePaused}
                waitingCount={stats.waitingCount}
                onCallNext={handleCallNext}
                onComplete={handleComplete}
                onSkip={handleSkip}
                actionLoading={actionLoading}
              />
            </div>

            <div className="col-xl-5 d-flex flex-column gap-3">
              <div className="ql-card-static p-3 p-sm-4">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <div className="d-flex align-items-center gap-2">
                    <span className="ql-dept-code">{department.code}</span>
                    <h6 className="fw-bold mb-0">{department.name}</h6>
                  </div>
                  <span
                    className={`badge rounded-pill px-3 py-1 ${
                      isQueuePaused
                        ? 'bg-secondary-subtle text-secondary border'
                        : 'bg-success-subtle text-success border border-success-subtle'
                    }`}
                  >
                    {isQueuePaused ? 'Paused' : 'Active'}
                  </span>
                </div>
                <div className="d-flex flex-wrap gap-3 small text-muted">
                  <span>
                    <i className="bi bi-clock me-1 text-primary" />
                    Avg {department.avgConsultationMinutes}m
                  </span>
                  <span>
                    <i className="bi bi-calendar3 me-1 text-primary" />
                    {queueSnapshot.dateKey}
                  </span>
                </div>
              </div>

              <div className="flex-grow-1">
                <QueueBreakdownChart
                  title="Consultation Progress"
                  segments={[
                    { label: 'Waiting', value: stats.waitingCount, color: '#F59E0B' },
                    {
                      label: 'Consulting',
                      value: stats.inConsultationCount,
                      color: '#3867E8',
                    },
                    { label: 'Completed', value: stats.completedCount, color: '#12B8A6' },
                    { label: 'Skipped', value: stats.skippedCount, color: '#64748B' },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Department Queue Table */}
          <div className="ql-card-static p-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pb-3 mb-3 border-bottom">
              <div className="d-flex flex-wrap gap-2">
                {LIST_TABS.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setListFilter(tab.key)}
                    className={`btn btn-sm px-3 rounded-3 ${
                      listFilter === tab.key
                        ? 'btn-ql-primary'
                        : 'btn-light border text-dark'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <small className="text-muted">
                {visibleListTokens.length} record
                {visibleListTokens.length === 1 ? '' : 's'}
              </small>
            </div>

            {visibleListTokens.length === 0 ? (
              <div className="text-center py-4 text-muted small">
                No {listFilter} tokens in {department.name} today.
              </div>
            ) : (
              <>
                {/* Mobile Card List */}
                <div className="d-md-none d-flex flex-column gap-3">
                  {visibleListTokens.map((token) => (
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
                        {token.patient?.name || 'Patient'}
                      </div>
                      <div className="small text-muted mb-2">
                        {token.patient?.phone || '—'} &bull;{' '}
                        {token.source === 'walk_in' ? 'Walk-in' : 'Online'}
                      </div>
                      <div className="small text-muted mb-2">
                        {token.status === 'waiting'
                          ? `Position #${token.queuePosition} • Est. ~${token.estimatedWaitMinutes}m`
                          : token.completedAt
                          ? `Completed ${new Date(
                              token.completedAt
                            ).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}`
                          : null}
                      </div>
                      {token.status === 'waiting' && (
                        <div className="pt-2 border-top">
                          <button
                            type="button"
                            className="btn btn-ql-outline btn-sm w-100"
                            disabled={Boolean(actionLoading)}
                            onClick={() => handleSkip(token._id)}
                          >
                            {actionLoading === `skip-${token._id}`
                              ? 'Skipping...'
                              : 'Skip Patient'}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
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
                        <th>Queue / Time</th>
                        <th className="text-end">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleListTokens.map((token) => (
                        <tr key={token._id}>
                          <td className="fw-bold text-dark tabular-nums">
                            {token.displayCode}
                          </td>
                          <td>
                            <div className="fw-semibold text-dark">
                              {token.patient?.name || 'Patient'}
                            </div>
                            <div className="small text-muted">
                              {token.patient?.phone || '—'}
                            </div>
                          </td>
                          <td>
                            <span className="badge bg-light text-dark border">
                              {token.source === 'walk_in'
                                ? 'Walk-in'
                                : 'Online'}
                            </span>
                          </td>
                          <td>
                            <StatusBadge status={token.status} />
                          </td>
                          <td className="small text-muted">
                            {token.status === 'waiting'
                              ? `Pos #${token.queuePosition} • ~${token.estimatedWaitMinutes}m`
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
                                className="btn btn-ql-outline btn-sm"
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
              </>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

export default DoctorDashboard;
