import { useCallback, useEffect, useMemo, useState } from 'react';
import DashboardLayout from '../../components/dashboard/DashboardLayout';
import StatWidget from '../../components/dashboard/StatWidget';
import QueueBreakdownChart from '../../components/dashboard/QueueBreakdownChart';
import WalkInFormCard from '../../components/receptionist/WalkInFormCard';
import QueueTable from '../../components/receptionist/QueueTable';
import { useAuth } from '../../context/useAuth';
import { useSocket } from '../../context/useSocket';
import { fetchActiveDepartments } from '../../api/departmentApi';
import { fetchDepartmentQueueRequest } from '../../api/queueApi';
import { cancelTokenRequest } from '../../api/tokenApi';
import { getApiErrorMessage } from '../../api/axios';

const QUEUE_FILTER_TABS = [
  { key: 'waiting', label: 'Waiting' },
  { key: 'in_consultation', label: 'In Consultation' },
  { key: 'completed', label: 'Completed' },
  { key: 'skipped', label: 'Skipped' },
];

function ReceptionistDashboard() {
  const { user } = useAuth();
  const { socket, isConnected, subscribeToDepartment, unsubscribeFromDepartment } =
    useSocket();
  const assignedDepartment = user?.department || null;

  const [activeTab, setActiveTab] = useState('queue');
  const [queueFilter, setQueueFilter] = useState('waiting');
  const [searchQuery, setSearchQuery] = useState('');

  const [departments, setDepartments] = useState([]);
  const [selectedDeptId, setSelectedDeptId] = useState(
    assignedDepartment?._id || ''
  );
  const [queueSnapshot, setQueueSnapshot] = useState(null);

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingQueue, setLoadingQueue] = useState(false);
  const [cancellingTokenId, setCancellingTokenId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadQueue = useCallback(async (departmentId) => {
    if (!departmentId) return;

    setLoadingQueue(true);
    try {
      const data = await fetchDepartmentQueueRequest(departmentId);
      setQueueSnapshot(data);
    } catch (err) {
      setQueueSnapshot(null);
      setFeedback({
        type: 'danger',
        message: getApiErrorMessage(err, 'Failed to load department queue.'),
      });
    } finally {
      setLoadingQueue(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function initReceptionist() {
      try {
        let targetDeptId = assignedDepartment?._id || '';

        if (!assignedDepartment) {
          const deptRes = await fetchActiveDepartments();
          if (!isMounted) return;
          const deptList = deptRes.departments || [];
          setDepartments(deptList);
          targetDeptId = deptList[0]?._id || '';
          setSelectedDeptId(targetDeptId);
        } else {
          setDepartments([assignedDepartment]);
        }

        if (targetDeptId) {
          const queueData = await fetchDepartmentQueueRequest(targetDeptId);
          if (isMounted) {
            setQueueSnapshot(queueData);
          }
        }
      } catch (err) {
        if (isMounted) {
          setFeedback({
            type: 'danger',
            message: getApiErrorMessage(err, 'Failed to load receptionist desk.'),
          });
        }
      } finally {
        if (isMounted) {
          setLoadingInitial(false);
        }
      }
    }

    initReceptionist();

    return () => {
      isMounted = false;
    };
  }, [assignedDepartment]);

  useEffect(() => {
    if (!socket || !isConnected || !selectedDeptId) return undefined;

    subscribeToDepartment(selectedDeptId);
    return () => {
      unsubscribeFromDepartment(selectedDeptId);
    };
  }, [
    socket,
    isConnected,
    selectedDeptId,
    subscribeToDepartment,
    unsubscribeFromDepartment,
  ]);

  useEffect(() => {
    if (!socket || !selectedDeptId) return undefined;

    const handleQueueUpdate = (payload) => {
      if (payload?.departmentId === selectedDeptId) {
        loadQueue(selectedDeptId);
      }
    };

    socket.on('queue:updated', handleQueueUpdate);
    return () => {
      socket.off('queue:updated', handleQueueUpdate);
    };
  }, [socket, selectedDeptId, loadQueue]);

  async function handleDepartmentChange(newDeptId) {
    setSelectedDeptId(newDeptId);
    setFeedback({ type: '', message: '' });
    await loadQueue(newDeptId);
  }

  async function handleWalkInSuccess(data) {
    setFeedback({
      type: 'success',
      message: `Walk-in token ${data.token.displayCode} issued for ${data.token.patient?.name} (Pos #${data.queue.queuePosition}, Est. ~${data.queue.estimatedWaitMinutes}m).`,
    });
    setActiveTab('queue');
    setQueueFilter('waiting');
    await loadQueue(selectedDeptId);
  }

  async function handleCancelToken(tokenId) {
    setCancellingTokenId(tokenId);
    setFeedback({ type: '', message: '' });

    try {
      const data = await cancelTokenRequest(tokenId);
      setFeedback({
        type: 'success',
        message: `Token ${data.token.displayCode} cancelled successfully.`,
      });
      await loadQueue(selectedDeptId);
    } catch (err) {
      setFeedback({
        type: 'danger',
        message: getApiErrorMessage(err, 'Failed to cancel token.'),
      });
    } finally {
      setCancellingTokenId(null);
    }
  }

  const rawTokensByFilter = useMemo(() => {
    if (!queueSnapshot) return [];
    switch (queueFilter) {
      case 'waiting':
        return queueSnapshot.waitingQueue || [];
      case 'in_consultation':
        return queueSnapshot.inConsultationTokens || [];
      case 'completed':
        return queueSnapshot.completedTokens || [];
      case 'skipped':
        return queueSnapshot.skippedTokens || [];
      default:
        return [];
    }
  }, [queueSnapshot, queueFilter]);

  const filteredTokens = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return rawTokensByFilter;

    return rawTokensByFilter.filter((token) => {
      const code = (token.displayCode || '').toLowerCase();
      const num = String(token.tokenNumber || '');
      const name = (token.patient?.name || '').toLowerCase();
      const phone = (token.patient?.phone || '').toLowerCase();
      return (
        code.includes(query) ||
        num.includes(query) ||
        name.includes(query) ||
        phone.includes(query)
      );
    });
  }, [rawTokensByFilter, searchQuery]);

  const stats = queueSnapshot?.stats || {
    waitingCount: 0,
    inConsultationCount: 0,
    completedCount: 0,
    skippedCount: 0,
  };

  const navItems = [
    {
      key: 'queue',
      label: 'Department Queue',
      icon: 'bi-list-ol',
      badge: stats.waitingCount,
    },
    {
      key: 'walkin',
      label: 'Register Walk-In',
      icon: 'bi-person-plus',
    },
  ];

  return (
    <DashboardLayout
      title="Receptionist Desk"
      subtitle={
        assignedDepartment
          ? `${assignedDepartment.name} (${assignedDepartment.code}) Desk`
          : 'Walk-in registration & department queue control'
      }
      user={user}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      actions={
        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-ql-primary btn-sm px-3"
            onClick={() => setActiveTab('walkin')}
          >
            <i className="bi bi-person-plus me-1" />
            New Walk-In
          </button>
          <button
            type="button"
            className="btn btn-ql-outline btn-sm px-3"
            onClick={() => loadQueue(selectedDeptId)}
            disabled={loadingInitial || loadingQueue || !selectedDeptId}
          >
            {loadingQueue ? (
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
            aria-label="Loading receptionist dashboard"
          />
          <p className="text-muted small mb-0">
            Loading department queue information...
          </p>
        </div>
      ) : activeTab === 'walkin' ? (
        <WalkInFormCard
          departments={departments}
          assignedDepartment={assignedDepartment}
          selectedDeptId={selectedDeptId}
          onSelectDept={handleDepartmentChange}
          onSuccess={handleWalkInSuccess}
        />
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

          {/* 2-Column Mixed Analytics + Department Control */}
          <div className="row g-3">
            <div className="col-xl-7">
              <QueueBreakdownChart
                title="Today's Queue Breakdown"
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

            <div className="col-xl-5">
              <div className="ql-card-static p-3 p-sm-4 h-100 d-flex flex-column justify-content-between">
                <div>
                  <label
                    htmlFor="recep-dept-select"
                    className="form-label small text-muted fw-semibold mb-1"
                  >
                    Active Department Queue
                  </label>
                  {assignedDepartment ? (
                    <div className="fw-bold fs-5 text-dark mb-2">
                      {assignedDepartment.name}{' '}
                      <span className="ql-dept-code ms-1">
                        {assignedDepartment.code}
                      </span>
                    </div>
                  ) : (
                    <select
                      id="recep-dept-select"
                      className="form-select mb-2"
                      value={selectedDeptId}
                      onChange={(e) => handleDepartmentChange(e.target.value)}
                    >
                      {departments.map((dept) => (
                        <option key={dept._id} value={dept._id}>
                          {dept.name} ({dept.code})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {queueSnapshot?.department && (
                  <div className="d-flex flex-wrap gap-2 pt-2">
                    <span
                      className={`badge rounded-pill px-3 py-2 ${
                        queueSnapshot.department.isQueuePaused
                          ? 'bg-secondary-subtle text-secondary border'
                          : 'bg-success-subtle text-success border border-success-subtle'
                      }`}
                    >
                      {queueSnapshot.department.isQueuePaused
                        ? 'Queue Paused'
                        : 'Queue Active'}
                    </span>
                    <span className="badge rounded-pill bg-light text-dark border px-3 py-2">
                      Avg ~{queueSnapshot.department.avgConsultationMinutes}m/patient
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Queue Management Table */}
          <div className="ql-card-static p-4">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 pb-3 mb-3 border-bottom">
              <div className="d-flex flex-wrap gap-2">
                {QUEUE_FILTER_TABS.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setQueueFilter(tab.key)}
                    className={`btn btn-sm px-3 rounded-3 ${
                      queueFilter === tab.key
                        ? 'btn-ql-primary'
                        : 'btn-light border text-dark'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="input-group input-group-sm ql-search-box">
                <span className="input-group-text bg-white">
                  <i className="bi bi-search text-muted" />
                </span>
                <input
                  type="search"
                  className="form-control"
                  placeholder="Search name, phone, token..."
                  aria-label="Search queue"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            {loadingQueue ? (
              <div className="text-center py-4">
                <div
                  className="spinner-border spinner-border-sm text-primary me-2"
                  role="status"
                />
                <span className="small text-muted">Loading queue...</span>
              </div>
            ) : (
              <QueueTable
                tokens={filteredTokens}
                emptyMessage={
                  searchQuery.trim()
                    ? 'No patients match your search.'
                    : `No ${queueFilter.replace('_', ' ')} patients today.`
                }
                onCancelToken={handleCancelToken}
                cancellingTokenId={cancellingTokenId}
              />
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

export default ReceptionistDashboard;
