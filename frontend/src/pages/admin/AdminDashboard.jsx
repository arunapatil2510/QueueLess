import { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '../../components/dashboard/DashboardLayout';
import AdminOverviewSection from '../../components/admin/AdminOverviewSection';
import StaffManagementSection from '../../components/admin/StaffManagementSection';
import DepartmentManagementSection from '../../components/admin/DepartmentManagementSection';
import { useAuth } from '../../context/useAuth';
import { useSocket } from '../../context/useSocket';
import { fetchAdminStatsRequest } from '../../api/adminApi';
import { fetchAllDepartmentsAdmin } from '../../api/departmentApi';
import { getApiErrorMessage } from '../../api/axios';

function AdminDashboard() {
  const { user } = useAuth();
  const { socket } = useSocket();

  const [activeTab, setActiveTab] = useState('overview');
  const [statsData, setStatsData] = useState(null);
  const [departments, setDepartments] = useState([]);

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const handleFeedback = useCallback((nextFeedback) => {
    setFeedback(nextFeedback);
  }, []);

  const refreshAdminCore = useCallback(async () => {
    try {
      const [statsRes, deptRes] = await Promise.all([
        fetchAdminStatsRequest(),
        fetchAllDepartmentsAdmin(),
      ]);
      setStatsData(statsRes);
      setDepartments(deptRes.departments || []);
    } catch (err) {
      setFeedback({
        type: 'danger',
        message: getApiErrorMessage(err, 'Failed to load admin dashboard data.'),
      });
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function initAdmin() {
      try {
        const [statsRes, deptRes] = await Promise.all([
          fetchAdminStatsRequest(),
          fetchAllDepartmentsAdmin(),
        ]);
        if (!isMounted) return;
        setStatsData(statsRes);
        setDepartments(deptRes.departments || []);
      } catch (err) {
        if (isMounted) {
          setFeedback({
            type: 'danger',
            message: getApiErrorMessage(
              err,
              'Failed to load admin dashboard data.'
            ),
          });
        }
      } finally {
        if (isMounted) {
          setLoadingInitial(false);
        }
      }
    }

    initAdmin();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!socket) return undefined;

    const handleQueueUpdate = () => {
      refreshAdminCore();
    };

    socket.on('queue:updated', handleQueueUpdate);
    return () => {
      socket.off('queue:updated', handleQueueUpdate);
    };
  }, [socket, refreshAdminCore]);

  async function handleManualRefresh() {
    setRefreshing(true);
    setFeedback({ type: '', message: '' });
    await refreshAdminCore();
    setRefreshing(false);
  }

  const navItems = [
    {
      key: 'overview',
      label: 'Overview & Stats',
      icon: 'bi-bar-chart-line',
    },
    {
      key: 'staff',
      label: 'Staff & Users',
      icon: 'bi-people',
      badge:
        (statsData?.stats?.totalDoctors ?? 0) +
        (statsData?.stats?.totalReceptionists ?? 0),
    },
    {
      key: 'departments',
      label: 'Departments',
      icon: 'bi-hospital',
      badge: departments.length,
    },
  ];

  return (
    <DashboardLayout
      title="Hospital Administrator Console"
      subtitle="Manage departments, staff accounts, assignments, and hospital queue metrics"
      user={user}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      actions={
        <button
          type="button"
          className="btn btn-ql-outline btn-sm px-3"
          onClick={handleManualRefresh}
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
            aria-label="Loading admin dashboard"
          />
          <p className="text-muted small mb-0">
            Loading hospital statistics, staff, and departments...
          </p>
        </div>
      ) : activeTab === 'overview' ? (
        <AdminOverviewSection
          stats={statsData?.stats}
          dateKey={statsData?.dateKey}
          departments={departments}
        />
      ) : activeTab === 'staff' ? (
        <StaffManagementSection
          departments={departments}
          onDataChanged={refreshAdminCore}
          onFeedback={handleFeedback}
        />
      ) : (
        <DepartmentManagementSection
          departments={departments}
          onDataChanged={refreshAdminCore}
          onFeedback={handleFeedback}
        />
      )}
    </DashboardLayout>
  );
}

export default AdminDashboard;
