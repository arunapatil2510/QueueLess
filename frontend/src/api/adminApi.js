import apiClient from './axios';

export async function fetchAdminStatsRequest() {
  const { data } = await apiClient.get('/admin/stats');
  return data;
}

export async function fetchAdminUsersRequest(params = {}) {
  const { data } = await apiClient.get('/admin/users', { params });
  return data;
}

export async function createStaffRequest(payload) {
  const isFormData = payload instanceof FormData;
  const { data } = await apiClient.post('/admin/staff', payload, {
    headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
  });
  return data;
}

export async function updateStaffRequest(staffId, payload) {
  const isFormData = payload instanceof FormData;
  const { data } = await apiClient.put(`/admin/staff/${staffId}`, payload, {
    headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
  });
  return data;
}

export async function assignStaffDepartmentRequest(staffId, departmentId) {
  const { data } = await apiClient.patch(`/admin/staff/${staffId}/department`, {
    departmentId,
  });
  return data;
}

export async function updateStaffStatusRequest(staffId, isActive) {
  const { data } = await apiClient.patch(`/admin/staff/${staffId}/status`, {
    isActive,
  });
  return data;
}
