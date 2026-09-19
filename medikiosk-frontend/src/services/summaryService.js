import api from './apiClient';

export const generateSummary = async (visitId) => {
  return api.post('/summary/generate', { visitId }, { timeout: 35000 });
};

export const getSummary = async (id) => {
  return api.get(`/summary/${id}`);
};

