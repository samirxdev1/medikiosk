import apiClient from './apiClient';

export const initAbha = async (abhaNumber) => {
  return apiClient.post('/auth/abha/init', { abhaNumber });
};

export const verifyAbhaOtp = async (txnId, otp) => {
  return apiClient.post('/auth/abha/verify', { txnId, otp });
};

export const grantConsent = async (patientId, consentGranted) => {
  return apiClient.post('/auth/consent', { patientId, consentGranted });
};

export const getDepartments = async (ayushOnly = false) => {
  const url = ayushOnly ? '/departments?ayushOnly=true' : '/departments';
  return apiClient.get(url);
};

export const startVisit = async (patientId, department) => {
  return apiClient.post('/visit/start', { patientId, department });
};

export const initAadhaar = async (aadhaarNumber) => {
  return apiClient.post('/auth/aadhaar/init', { aadhaarNumber });
};

export const verifyAadhaarOtp = async (txnId, otp) => {
  return apiClient.post('/auth/aadhaar/verify', { txnId, otp });
};

export const registerPatient = async (patientData) => {
  return apiClient.post('/patient/register-new', patientData);
};

export const logoutApi = async () => {
  return apiClient.post('/auth/logout');
};

