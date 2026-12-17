import api from './axios.js';

// Sign-up, sign-in and sign-out are handled by Clerk. This returns the HireLens
// user record (and creates it on the first call after signing up).
export const fetchMe = () => api.get('/auth/me').then((res) => res.data.user);
