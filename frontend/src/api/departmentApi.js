import apiClient from './axios';

export async function fetchActiveDepartments() {
  const { data } = await apiClient.get('/departments');
  return data;
}

export async function fetchAllDepartmentsAdmin() {
  const { data } = await apiClient.get('/departments/all');
  return data;
}

export async function createDepartmentRequest(payload) {
  const { data } = await apiClient.post('/departments', payload);
  return data;
}

export async function updateDepartmentRequest(departmentId, payload) {
  const { data } = await apiClient.put(`/departments/${departmentId}`, payload);
  return data;
}

export async function updateDepartmentStatusRequest(departmentId, isActive) {
  const { data } = await apiClient.patch(
    `/departments/${departmentId}/status`,
    { isActive }
  );
  return data;
}

export async function updateDepartmentQueueStatusRequest(
  departmentId,
  isQueuePaused
) {
  const { data } = await apiClient.patch(
    `/departments/${departmentId}/queue-status`,
    { isQueuePaused }
  );
  return data;
}
