import api from './apiClient';

export const getFhirRecord = async (patientId) => {
  const response = await api.get(`/patient/${patientId}/fhir-record`);
  return response.data;
};

