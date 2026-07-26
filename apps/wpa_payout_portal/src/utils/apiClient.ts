import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

// Server-side session forwarder or client request context binding
apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const sessionId = sessionStorage.getItem('WPA_PORTAL_SESSION_ID') || localStorage.getItem('WPA_ADMIN_SESSION_ID');
    if (sessionId) {
      config.headers['Authorization'] = `Bearer ${sessionId}`;
    }
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});
