import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    if (!error.response) {
      return Promise.reject({
        code: 'NETWORK_ERROR',
        message: 'Unable to reach the server. Please check your connection and try again.',
      });
    }
    
    return Promise.reject({
      code: error.response.data?.error || 'UNKNOWN_ERROR',
      message: error.response.data?.message || 'An unexpected error occurred.',
    });
  }
);

export default apiClient;
