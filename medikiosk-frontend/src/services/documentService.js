const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

const getAuthHeaders = (isFormData = false) => {
  const token = sessionStorage.getItem('token');
  const headers = {};
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

export const uploadDocument = async (file, patientId, documentType) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('patientId', patientId);
  formData.append('documentType', documentType);

  const response = await fetch(`${API_BASE_URL}/document/upload`, {
    method: 'POST',
    headers: getAuthHeaders(true),
    body: formData,
  });
  
  const data = await response.json();
  if (!response.ok || !data.success) {
    const error = new Error(data.message || 'Upload failed');
    error.response = { status: response.status, data };
    throw error;
  }
  return data;
};

export const processDocument = async (documentId) => {
  const response = await fetch(`${API_BASE_URL}/document/${documentId}/process`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  const data = await response.json();
  if (!response.ok || !data.success) {
    const error = new Error(data.message || 'Process failed');
    error.response = { status: response.status, data };
    throw error;
  }
  return data;
};

export const extractEntities = async (documentId) => {
  const response = await fetch(`${API_BASE_URL}/document/${documentId}/extract`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  const data = await response.json();
  if (!response.ok || !data.success) {
    const error = new Error(data.message || 'Extract failed');
    error.response = { status: response.status, data };
    throw error;
  }
  return data;
};

export const getPatientDocuments = async (patientId) => {
  const response = await fetch(`${API_BASE_URL}/patient/${patientId}/documents`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  const data = await response.json();
  if (!response.ok || !data.success) {
    const error = new Error(data.message || 'Failed to fetch documents');
    error.response = { status: response.status, data };
    throw error;
  }
  return data;
};

export const getPatientDocumentTimeline = async (patientId) => {
  const response = await fetch(`${API_BASE_URL}/patient/${patientId}/documents/timeline`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  const data = await response.json();
  if (!response.ok || !data.success) {
    const error = new Error(data.message || 'Failed to fetch timeline');
    error.response = { status: response.status, data };
    throw error;
  }
  return data;
};
