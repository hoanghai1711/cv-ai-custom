import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api',
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

// attach JWT access token from localStorage to every request,
// except for the login endpoint
api.interceptors.request.use(config => {
  const url = config.url || '';
  if (url.includes('/login')) {
    return config;
  }

  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// no automatic refresh – 401s are handled by route guards / UI
api.interceptors.response.use(
  response => response,
  error => Promise.reject(error)
);

export default api;
