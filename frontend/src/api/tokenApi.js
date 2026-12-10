import apiClient from './axios';

export async function generateTokenRequest(departmentId) {
  const { data } = await apiClient.post('/tokens', { departmentId });
  return data;
}

export async function generateWalkInTokenRequest(payload) {
  const { data } = await apiClient.post('/tokens/walk-in', payload);
  return data;
}

export async function fetchMyTokensRequest(includeAll = true) {
  const { data } = await apiClient.get('/tokens/my', {
    params: { all: includeAll },
  });
  return data;
}

export async function fetchTokenByIdRequest(tokenId) {
  const { data } = await apiClient.get(`/tokens/${tokenId}`);
  return data;
}

export async function cancelTokenRequest(tokenId) {
  const { data } = await apiClient.patch(`/tokens/${tokenId}/cancel`);
  return data;
}
