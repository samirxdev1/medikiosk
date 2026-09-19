import axios from 'axios';

// Default client timeout set to 35 seconds as a safety margin for LLM-backed endpoints.
// Note: With Fix 1 (MINIMAL thinking level for gemini-3.6-flash), backend responses arrive in ~2-5s,
// so this generous timeout is a buffer against rare transient network delays.
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 35000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => {
    // If backend returns { success: false, ... }, throw error object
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
    
    // Network or connection error
    const netErr = new Error('Unable to reach the server. Please check your connection and try again.');
    netErr.code = 'NETWORK_ERROR';
    return Promise.reject(netErr);
  }
);

export default apiClient;
