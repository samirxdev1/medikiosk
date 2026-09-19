import api from './apiClient';

export const getFhirRecord = async (patientId) => {
  return api.get(`/patient/${patientId}/fhir-record`);
};

