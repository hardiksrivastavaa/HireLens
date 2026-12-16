import axios from 'axios';
import NProgress from 'nprogress';

NProgress.configure({ showSpinner: false });

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

let activeRequests = 0;
const startProgress = () => {
  if (activeRequests++ === 0) NProgress.start();
};
const stopProgress = () => {
  if (--activeRequests <= 0) {
    activeRequests = 0;
    NProgress.done();
  }
};

// Called when the session has expired; AuthContext sets it.
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

api.interceptors.request.use((config) => {
  startProgress();
  return config;
});

api.interceptors.response.use(
  (response) => {
    stopProgress();
    return response;
  },
  (error) => {
    stopProgress();
    const isAuthCall = error.config?.url?.startsWith('/auth/');
    if (error.response?.status === 401 && !isAuthCall) onUnauthorized();
    return Promise.reject(error);
  },
);

/** Gets a readable message from any API error. */
export function getErrorMessage(error, fallback = 'Something went wrong') {
  if (error.code === 'ERR_NETWORK') return 'Cannot reach the server. Is the backend running?';
  return error.response?.data?.message || fallback;
}

export default api;
