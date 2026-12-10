import apiClient from './axios';

export async function registerPatientRequest(payload) {
  const { data } = await apiClient.post('/auth/register', payload);
  return data;
}

export async function loginRequest(payload) {
  const { data } = await apiClient.post('/auth/login', payload);
  return data;
}

export async function fetchCurrentUserRequest() {
  const { data } = await apiClient.get('/auth/me');
  return data;
}
