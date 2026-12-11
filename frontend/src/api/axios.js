import axios from 'axios';
import toast from 'react-hot-toast';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL.replace(/\/$/, '')}/api/v1` : '/api/v1',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  try {
    const stored = localStorage.getItem('lms-auth');
    if (stored) {
      const { state } = JSON.parse(stored);
      if (state?.token) {
        config.headers.Authorization = `Bearer ${state.token}`;
      }
    }
  } catch {}
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const unavailable = !err.response || [502, 503, 504].includes(err.response.status);
    const message = err.response?.data?.message || (unavailable ? 'Backend unavailable. Check that the API and MongoDB are running, then retry.' : 'Something went wrong');
    if (err.response?.status === 401 && !/\/auth\/(login|register)$/.test(err.config?.url||'')) {
      localStorage.removeItem('lms-auth');
      window.location.href = '/login';
    } else if (err.response?.status !== 404) {
      toast.error(message, { id: unavailable ? "backend-unavailable" : undefined });
    }
    return Promise.reject(err);
  }
);

export default api;