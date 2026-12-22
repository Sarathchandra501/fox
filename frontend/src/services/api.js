import axios from 'axios';

const rawEnvUrl = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL)
  ? String(import.meta.env.VITE_API_URL).trim()
  : '';
const isValidApiUrl = !rawEnvUrl || /^(\/|https?:\/\/)/i.test(rawEnvUrl);
if (!isValidApiUrl && typeof console !== 'undefined') {
  console.warn('[DIGIFOX API] Ignoring invalid VITE_API_URL; falling back to /api/v1.');
}

const PROD_DEFAULT_API_URL = 'https://api.digifoxneotech.online/api/v1';
const isProdDomain =
  typeof window !== 'undefined' &&
  /(^|\.)digifoxneotech\.online$/i.test(window.location.hostname || '');

const API_BASE_URL = (rawEnvUrl && isValidApiUrl)
  ? rawEnvUrl
  : (isProdDomain ? PROD_DEFAULT_API_URL : '/api/v1');

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

function readCookie(name) {
  if (typeof document === 'undefined' || !document.cookie) return '';
  const prefix = `${name}=`;
  const parts = document.cookie.split(';');
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i].trim();
    if (part.startsWith(prefix)) {
      try {
        return decodeURIComponent(part.slice(prefix.length));
      } catch {
        return part.slice(prefix.length);
      }
    }
  }
  return '';
}

// Request interceptor to attach double-submit CSRF token and let browser set FormData boundaries
api.interceptors.request.use(
  (config) => {
    const method = String(config.method || 'GET').toUpperCase();
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      const csrfToken = readCookie('digifox_csrf');
      if (csrfToken) {
        config.headers['X-CSRF-Token'] = csrfToken;
      }
    }
    if (config.data instanceof FormData && config.headers) {
      if (!config.timeout || config.timeout < 300000) {
        config.timeout = 300000;
      }
      if (typeof config.headers.delete === 'function') {
        config.headers.delete('Content-Type');
      } else {
        delete config.headers['Content-Type'];
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for standardized error capture
api.interceptors.response.use(
  (response) => {
    const respType = String(response?.config?.responseType || '').toLowerCase();
    const contentType = String(response?.headers?.['content-type'] || '').toLowerCase();
    if (
      respType !== 'blob' &&
      respType !== 'arraybuffer' &&
      typeof response?.data === 'string' &&
      (contentType.includes('text/html') || /<(?:!doctype|html)\b/i.test(response.data))
    ) {
      const err = new Error('Backend API service is currently unavailable.');
      err.code = 'BACKEND_UNAVAILABLE';
      err.config = response.config;
      err.response = {
        status: 503,
        statusText: 'Service Unavailable',
        headers: response.headers,
        data: {
          success: false,
          message: 'Backend API service is not connected yet. Public pages are available; sign-in and submissions will activate once the backend is connected.'
        }
      };
      return Promise.reject(err);
    }
    return response;
  },
  (error) => {
    const status = error.response?.status;
    const contentType = String(error.response?.headers?.['content-type'] || '').toLowerCase();
    const rawData = typeof error.response?.data === 'string' ? error.response.data.trim() : '';
    const isHtmlErrorBody =
      contentType.includes('text/html') ||
      rawData.startsWith('<!doctype') ||
      rawData.startsWith('<!DOCTYPE') ||
      rawData.startsWith('<html');
    if (status === 404 && isHtmlErrorBody && error.config?.responseType !== 'blob') {
      error.code = 'BACKEND_UNAVAILABLE';
      error.response.data = {
        success: false,
        message: 'Backend API service is currently unavailable. Please ensure the API server is connected.'
      };
      return Promise.reject(error);
    }
    const msg = String(error.response?.data?.message || '');
    const isAccountBlocked = status === 403 && /account is (suspended|disabled)|account activation pending/i.test(msg);
    if (status === 401 || isAccountBlocked) {
      if (!window.location.pathname.includes('/login')) {
        localStorage.removeItem('digifox_user');
        window.dispatchEvent(new Event('digifox:auth-expired'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
