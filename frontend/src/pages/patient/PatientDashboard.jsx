import { useCallback, useEffect, useMemo, useState } from 'react';
import DashboardLayout from '../../components/dashboard/DashboardLayout';
import StatWidget from '../../components/dashboard/StatWidget';
import ActiveTokenCard from '../../components/patient/ActiveTokenCard';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/useAuth';
import { useSocket } from '../../context/useSocket';
import { fetchActiveDepartments } from '../../api/departmentApi';
import {
  cancelTokenRequest,
  fetchMyTokensRequest,
  fetchTokenByIdRequest,
  generateTokenRequest,
} from '../../api/tokenApi';
import { getApiErrorMessage } from '../../api/axios';

const ACTIVE_STATUSES = ['waiting', 'in_consultation'];

function PatientDashboard() {
  const { user } = useAuth();
  const { socket, isConnected, subscribeToDepartment, unsubscribeFromDepartment } =
    useSocket();

  const [activeTab, setActiveTab] = useState('queue');
  const [departments, setDepartments] = useState([]);
  const [tokens, setTokens] = useState([]);
  const [selectedDeptId, setSelectedDeptId] = useState('');

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [generatingDeptId, setGeneratingDeptId] = useState(null);
  const [refreshingTokenId, setRefreshingTokenId] = useState(null);
  const [refreshingAll, setRefreshingAll] = useState(false);
  const [cancellingTokenId, setCancellingTokenId] = useState(null);

  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadDashboardData = useCallback(async () => {
    try {
      const [deptRes, tokenRes] = await Promise.all([
        fetchActiveDepartments(),
        fetchMyTokensRequest(true),
      ]);
      const deptList = deptRes.departments || [];
      setDepartments(deptList);
      setTokens(tokenRes.tokens || []);

      setSelectedDeptId((prev) => {
        if (prev && deptList.some((d) => d._id === prev)) return prev;
        const firstAvailable = deptList.find((d) => !d.isQueuePaused);
        return firstAvailable?._id || deptList[0]?._id || '';
      });
    } catch (err) {
      setFeedback({
        type: 'danger',
        message: getApiErrorMessage(err, 'Failed to load dashboard data.'),
      });
    } finally {
      setLoadingInitial(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function initDashboard() {
      try {
        const [deptRes, tokenRes] = await Promise.all([
          fetchActiveDepartments(),
          fetchMyTokensRequest(true),
        ]);
        if (!isMounted) return;

        const deptList = deptRes.departments || [];
        setDepartments(deptList);
        setTokens(tokenRes.tokens || []);
        setSelectedDeptId((prev) => {
          if (prev && deptList.some((d) => d._id === prev)) return prev;
          const firstAvailable = deptList.find((d) => !d.isQueuePaused);
          return firstAvailable?._id || deptList[0]?._id || '';
        });
      } catch (err) {
        if (isMounted) {
          setFeedback({
            type: 'danger',
            message: getApiErrorMessage(err, 'Failed to load dashboard data.'),
          });
        }
      } finally {
        if (isMounted) {
          setLoadingInitial(false);
        }
      }
    }

    initDashboard();

    return () => {
      isMounted = false;
    };
  }, []);

  const activeTokens = useMemo(
    () => tokens.filter((t) => ACTIVE_STATUSES.includes(t.status)),
    [tokens]
  );

  const previousTokens = useMemo(
    () => tokens.filter((t) => !ACTIVE_STATUSES.includes(t.status)),
    [tokens]
  );

  const completedCount = useMemo(
    () => tokens.filter((t) => t.status === 'completed').length,
    [tokens]
  );

  const nearestWaitMins = useMemo(() => {
    if (activeTokens.length === 0) return '—';
    const min = Math.min(
      ...activeTokens.map((t) =>
        t.status === 'in_consultation' ? 0 : t.estimatedWaitMinutes ?? 0
      )
    );
    return `${min}m`;
  }, [activeTokens]);

  const activeDepartmentIds = useMemo(
    () =>
      new Set(
        activeTokens
          .map((t) => t.department?._id || t.department)
          .filter(Boolean)
      ),
    [activeTokens]
  );

  const activeDeptKey = useMemo(
    () => Array.from(activeDepartmentIds).sort().join(','),
    [activeDepartmentIds]
  );

  useEffect(() => {
    if (!socket || !isConnected || !activeDeptKey) return undefined;

    const deptIds = activeDeptKey.split(',').filter(Boolean);
    deptIds.forEach((deptId) => subscribeToDepartment(deptId));

    return () => {
      deptIds.forEach((deptId) => unsubscribeFromDepartment(deptId));
    };
  }, [
    socket,
    isConnected,
    activeDeptKey,
    subscribeToDepartment,
    unsubscribeFromDepartment,
  ]);

  useEffect(() => {
    if (!socket) return undefined;

    const handleQueueUpdate = () => {
      loadDashboardData();
    };

    socket.on('queue:updated', handleQueueUpdate);
    return () => {
      socket.off('queue:updated', handleQueueUpdate);
    };
  }, [socket, loadDashboardData]);

  async function handleGenerateToken(departmentId) {
    if (!departmentId) return;

    setGeneratingDeptId(departmentId);
    setFeedback({ type: '', message: '' });

    try {
      const data = await generateTokenRequest(departmentId);
      setFeedback({
        type: 'success',
        message: `Virtual token ${data.token.displayCode} generated for ${data.token.department?.name}.`,
      });
      await loadDashboardData();
    } catch (err) {
      setFeedback({
        type: 'danger',
        message: getApiErrorMessage(err, 'Could not generate token.'),
      });
    } finally {
      setGeneratingDeptId(null);
    }
  }

  async function handleRefreshSingleToken(tokenId) {
    setRefreshingTokenId(tokenId);
    setFeedback({ type: '', message: '' });

    try {
      const data = await fetchTokenByIdRequest(tokenId);
      setTokens((prev) =>
        prev.map((item) => (item._id === tokenId ? data.token : item))
      );
    } catch (err) {
      setFeedback({
        type: 'danger',
        message: getApiErrorMessage(err, 'Failed to refresh token status.'),
      });
    } finally {
      setRefreshingTokenId(null);
    }
  }

  async function handleRefreshAll() {
    setRefreshingAll(true);
    setFeedback({ type: '', message: '' });
    await loadDashboardData();
    setRefreshingAll(false);
  }

  async function handleCancelToken(tokenId) {
    setCancellingTokenId(tokenId);
    setFeedback({ type: '', message: '' });

    try {
      const data = await cancelTokenRequest(tokenId);
      setFeedback({
        type: 'success',
        message: `Token ${data.token.displayCode} has been cancelled.`,
      });
      await loadDashboardData();
    } catch (err) {
      setFeedback({
        type: 'danger',
        message: getApiErrorMessage(err, 'Failed to cancel token.'),
      });
    } finally {
      setCancellingTokenId(null);
    }
  }

  const navItems = [
    {
      key: 'queue',
      label: 'Queue & Booking',
      icon: 'bi-ticket-perforated',
      badge: activeTokens.length,
    },
    {
      key: 'history',
      label: 'Token History',
      icon: 'bi-clock-history',
      badge: previousTokens.length,
    },
  ];

  const selectedDepartment = departments.find((d) => d._id === selectedDeptId);
  const selectedAlreadyActive = selectedDeptId
    ? activeDepartmentIds.has(selectedDeptId)
    : false;

  return (
    <DashboardLayout
      title={`Welcome, ${user?.name || 'Patient'}`}
      subtitle="Live virtual tokens, queue progress, and department booking"
      user={user}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      actions={
        <button
          type="button"
          className="btn btn-ql-outline btn-sm px-3"
          onClick={handleRefreshAll}
          disabled={loadingInitial || refreshingAll}
        >
          {refreshingAll ? (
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
              Refresh All
            </>
          )}
        </button>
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
            aria-label="Loading patient dashboard"
          />
          <p className="text-muted small mb-0">
            Loading departments and your queue tokens...
          </p>
        </div>
      ) : activeTab === 'queue' ? (
        <div className="d-flex flex-column gap-4">
          {/* Compact KPI Strip */}
          <div className="row g-3">
            <div className="col-12 col-sm-6 col-xl-3">
              <StatWidget
                label="Active Tokens"
                value={activeTokens.length}
                icon="bi-ticket-perforated"
                accent="blue"
              />
            </div>
            <div className="col-12 col-sm-6 col-xl-3">
              <StatWidget
                label="Nearest Est. Wait"
                value={nearestWaitMins}
                icon="bi-clock-history"
                accent="teal"
              />
            </div>
            <div className="col-12 col-sm-6 col-xl-3">
              <StatWidget
                label="Completed Visits"
                value={completedCount}
                icon="bi-check2-circle"
                accent="violet"
              />
            </div>
            <div className="col-12 col-sm-6 col-xl-3">
              <StatWidget
                label="Active Units"
                value={departments.length}
                icon="bi-hospital"
                accent="navy"
              />
            </div>
          </div>

          {/* Active Tokens */}
          <section>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">
                Active Tokens ({activeTokens.length})
              </h5>
              <span className="badge rounded-pill bg-white border text-muted">
                Real-Time Sync Enabled
              </span>
            </div>

            {activeTokens.length === 0 ? (
              <div className="ql-card-static p-4 text-center">
                <span className="ql-icon-box mx-auto mb-2">
                  <i className="bi bi-ticket-detailed" aria-hidden="true" />
                </span>
                <h6 className="fw-bold mb-1">No Active Tokens</h6>
                <p className="text-muted small mb-0">
                  Choose a department below to generate a virtual token.
                </p>
              </div>
            ) : (
              <div className="row g-3">
                {activeTokens.map((token) => (
                  <div key={token._id} className="col-md-6">
                    <ActiveTokenCard
                      token={token}
                      onRefresh={handleRefreshSingleToken}
                      onCancel={handleCancelToken}
                      isRefreshing={refreshingTokenId === token._id}
                      isCancelling={cancellingTokenId === token._id}
                    />
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Department Booking Grid */}
          <section className="ql-card-static p-4">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 pb-3 mb-4 border-bottom">
              <div>
                <h5 className="fw-bold mb-0">Book Department Token</h5>
                <small className="text-muted">
                  1 active token per department per day
                </small>
              </div>

              {departments.length > 0 && (
                <div className="d-flex flex-column flex-sm-row gap-2 w-100 w-md-auto">
                  <select
                    className="form-select form-select-sm"
                    aria-label="Select Department"
                    value={selectedDeptId}
                    onChange={(e) => setSelectedDeptId(e.target.value)}
                  >
                    {departments.map((dept) => (
                      <option key={dept._id} value={dept._id}>
                        {dept.name} ({dept.code})
                        {dept.isQueuePaused ? ' — Paused' : ''}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-ql-primary btn-sm px-3 text-nowrap"
                    disabled={
                      !selectedDepartment ||
                      selectedDepartment.isQueuePaused ||
                      selectedAlreadyActive ||
                      generatingDeptId !== null
                    }
                    onClick={() => handleGenerateToken(selectedDeptId)}
                  >
                    {generatingDeptId === selectedDeptId ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-1"
                          role="status"
                          aria-hidden="true"
                        />
                        Booking...
                      </>
                    ) : selectedAlreadyActive ? (
                      'Active Token Exists'
                    ) : selectedDepartment?.isQueuePaused ? (
                      'Queue Paused'
                    ) : (
                      <>
                        <i className="bi bi-plus-circle me-1" />
                        Get Token
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {departments.length === 0 ? (
              <div className="text-center py-4 text-muted small">
                No active departments available.
              </div>
            ) : (
              <div className="row g-3">
                {departments.map((dept) => {
                  const hasActive = activeDepartmentIds.has(dept._id);
                  const isSelected = selectedDeptId === dept._id;
                  const isDisabled =
                    dept.isQueuePaused ||
                    hasActive ||
                    generatingDeptId !== null;

                  return (
                    <div key={dept._id} className="col-md-6 col-xl-4">
                      <div
                        className={`ql-card p-3 h-100 d-flex flex-column ${
                          isSelected ? 'border-primary' : ''
                        }`}
                        style={
                          isSelected
                            ? { outline: '2px solid rgba(56, 103, 232, 0.45)' }
                            : undefined
                        }
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedDeptId(dept._id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedDeptId(dept._id);
                          }
                        }}
                      >
                        <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                          <span className="ql-dept-code">{dept.code}</span>
                          {dept.isQueuePaused ? (
                            <span className="badge rounded-pill bg-secondary-subtle text-secondary border">
                              Paused
                            </span>
                          ) : (
                            <span className="badge rounded-pill bg-success-subtle text-success border border-success-subtle">
                              Active
                            </span>
                          )}
                        </div>

                        <h6 className="fw-bold mb-1">{dept.name}</h6>
                        <p className="text-muted small flex-grow-1 mb-3">
                          {dept.description || 'Outpatient consultation unit.'}
                        </p>

                        <div className="d-flex justify-content-between align-items-center pt-2 border-top">
                          <span className="small text-muted fw-medium">
                            <i className="bi bi-clock me-1 text-primary" />~
                            {dept.avgConsultationMinutes}m
                          </span>
                          <button
                            type="button"
                            className={`btn btn-sm ${
                              hasActive
                                ? 'btn-outline-secondary'
                                : 'btn-ql-primary'
                            }`}
                            disabled={isDisabled}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDeptId(dept._id);
                              handleGenerateToken(dept._id);
                            }}
                          >
                            {generatingDeptId === dept._id
                              ? 'Booking...'
                              : hasActive
                              ? 'Active'
                              : dept.isQueuePaused
                              ? 'Paused'
                              : 'Book Token'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : (
        /* Token History Tab */
        <section className="ql-card-static p-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold mb-0">
              Token History ({previousTokens.length})
            </h5>
          </div>

          {previousTokens.length === 0 ? (
            <div className="text-center py-4 text-muted small">
              No completed, skipped, or cancelled tokens yet.
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="d-md-none d-flex flex-column gap-3">
                {previousTokens.map((token) => (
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
                    <div className="small fw-medium text-dark mb-1">
                      {token.department?.name}{' '}
                      <span className="ql-dept-code ms-1">
                        {token.department?.code}
                      </span>
                    </div>
                    <div className="d-flex justify-content-between align-items-center small text-muted pt-2 border-top">
                      <span>{token.dateKey}</span>
                      <span>
                        {token.source === 'walk_in' ? 'Walk-in' : 'Online'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="table-responsive d-none d-md-block">
                <table className="table ql-table align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Token</th>
                      <th>Department</th>
                      <th>Date</th>
                      <th>Source</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previousTokens.map((token) => (
                      <tr key={token._id}>
                        <td className="fw-bold text-dark tabular-nums">
                          {token.displayCode}
                        </td>
                        <td>
                          <span className="fw-medium">
                            {token.department?.name}
                          </span>{' '}
                          <span className="ql-dept-code ms-1">
                            {token.department?.code}
                          </span>
                        </td>
                        <td className="small text-muted">{token.dateKey}</td>
                        <td>
                          <span className="badge bg-light text-dark border">
                            {token.source === 'walk_in' ? 'Walk-in' : 'Online'}
                          </span>
                        </td>
                        <td>
                          <StatusBadge status={token.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}
    </DashboardLayout>
  );
}

export default PatientDashboard;
