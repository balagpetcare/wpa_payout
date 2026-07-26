import axios from 'axios';

// Client requests are routed through the local Next.js BFF proxy (/api/backend)
const API_BASE_URL = typeof window !== 'undefined' ? '/api/backend' : (process.env.PAYOUT_API_URL || 'http://localhost:8080/api/v1');

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  withCredentials: true // Attach HttpOnly session cookie
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== 'undefined' && error.response && error.response.status === 401) {
      if (!window.location.pathname.startsWith('/auth/sign-in')) {
        window.location.href = '/auth/sign-in';
      }
    }
    return Promise.reject(error);
  }
);
