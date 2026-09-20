import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const createPhysicianClient = () => {
  const client = axios.create({
    baseURL: API_BASE_URL,
    timeout: 35000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  client.interceptors.request.use(
    (config) => {
      const token = sessionStorage.getItem('physicianToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  client.interceptors.response.use(
    (response) => {
      if (response.data && response.data.success === false) {
        const errObj = new Error(response.data.message || 'API request returned failure state');
        errObj.code = response.data.error || 'API_FAILURE';
        errObj.data = response.data;
        throw errObj;
      }
      return response.data;
    },
    (error) => {
      if (error.response) {
        const errData = error.response.data;
        const errObj = new Error(errData?.message || 'An error occurred on the server.');
        errObj.code = errData?.error || `HTTP_${error.response.status}`;
        errObj.status = error.response.status;
        errObj.data = errData;
        return Promise.reject(errObj);
      }
      const netErr = new Error('Unable to reach the server. Please check your connection and try again.');
      netErr.code = 'NETWORK_ERROR';
      return Promise.reject(netErr);
    }
  );

  return client;
};

const physicianClient = createPhysicianClient();

export const seedDemoAccount = async () => {
  // The interceptor returns response.data (the full API body: {success, data, message})
  // So we return .data from that to get the actual payload
  const apiBody = await physicianClient.post('/physician/seed-demo-account');
  return apiBody.data;
};

export const loginPhysician = async (staffId, password) => {
  // Returns { token, physician } from the data field
  const apiBody = await physicianClient.post('/physician/login', { staffId, password });
  return apiBody.data;
};

export const getPhysicianQueue = async (department, status) => {
  const params = {};
  if (department && department !== 'all') {
    params.department = department;
  }
  if (status) {
    params.status = status;
  }
  // Returns { queue: [...] } from the data field
  const apiBody = await physicianClient.get('/physician/queue', { params });
  return apiBody.data;
};

export const getDepartments = async () => {
  // Returns { departments: [...] } from the data field
  const apiBody = await physicianClient.get('/departments');
  return apiBody.data;
};

// GET /api/physician/visit/:visitId/full-record
// Returns { visit, patient, conversation, documents, summary, fhirBundle }
export const getFullRecord = async (visitId) => {
  const apiBody = await physicianClient.get(`/physician/visit/${visitId}/full-record`);
  return apiBody.data;
};

// PUT /api/summary/:id/edit — partial update, only send changed fields
// body: { structuredSummary: { [fieldName]: updatedValue } }
// Returns { summaryId, structuredSummary, editedByPhysician }
export const editSummary = async (summaryId, partialStructuredSummary) => {
  const apiBody = await physicianClient.put(`/summary/${summaryId}/edit`, {
    structuredSummary: partialStructuredSummary,
  });
  return apiBody.data;
};

// POST /api/summary/:id/confirm — idempotent, no body
// Returns { summaryId, status: "confirmed" }
export const confirmSummary = async (summaryId) => {
  const apiBody = await physicianClient.post(`/summary/${summaryId}/confirm`);
  return apiBody.data;
};
