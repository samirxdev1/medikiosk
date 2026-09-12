import apiClient from './apiClient';

export async function getLanguages() {
  const envelope = await apiClient.get('/languages');
  return envelope.data.languages;
}
