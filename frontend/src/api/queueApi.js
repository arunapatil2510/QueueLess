import apiClient from './axios';

export async function fetchDepartmentQueueRequest(departmentId) {
  const { data } = await apiClient.get(`/queue/department/${departmentId}`);
  return data;
}

export async function fetchMyDepartmentQueueRequest() {
  const { data } = await apiClient.get('/queue/my-department');
  return data;
}

export async function callNextPatientRequest() {
  const { data } = await apiClient.post('/queue/call-next');
  return data;
}

export async function completeTokenRequest(tokenId) {
  const { data } = await apiClient.patch(`/queue/tokens/${tokenId}/complete`);
  return data;
}

export async function skipTokenRequest(tokenId) {
  const { data } = await apiClient.patch(`/queue/tokens/${tokenId}/skip`);
  return data;
}

export async function pauseDoctorQueueRequest() {
  const { data } = await apiClient.patch('/queue/pause');
  return data;
}

export async function resumeDoctorQueueRequest() {
  const { data } = await apiClient.patch('/queue/resume');
  return data;
}
