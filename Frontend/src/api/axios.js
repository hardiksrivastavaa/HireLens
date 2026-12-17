import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Returns the current Clerk session token; AuthContext sets it.
let getSessionToken = async () => null;
export const setTokenGetter = (getter) => {
  getSessionToken = getter;
};

// Send the Clerk session token with every request, so the API knows who is signed in.
api.interceptors.request.use(async (config) => {
  const token = await getSessionToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Called when the session has expired; AuthContext sets it.
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) onUnauthorized();
    return Promise.reject(error);
  },
);

/** Gets a readable message from any API error. */
export function getErrorMessage(error, fallback = 'Something went wrong') {
  if (error.code === 'ERR_NETWORK') return 'Cannot reach the server. Is the backend running?';
  return error.response?.data?.message || fallback;
}

export default api;
