import api from './apiClient';

export const generateSummary = async (visitId) => {
  const response = await api.post('/api/summary/generate', { visitId });
  return response.data;
};

export const getSummary = async (id) => {
  const response = await api.get(`/api/summary/${id}`);
  return response.data;
};
