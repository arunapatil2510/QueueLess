import apiClient from './axios';

export async function fetchPublicDoctors() {
  const { data } = await apiClient.get('/doctors');
  return data;
}
