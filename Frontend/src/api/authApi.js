import api from './axios.js';

export const registerUser = (data) => api.post('/auth/register', data).then((res) => res.data.user);
export const loginUser = (data) => api.post('/auth/login', data).then((res) => res.data.user);
export const logoutUser = () => api.post('/auth/logout');
export const fetchMe = () => api.get('/auth/me').then((res) => res.data.user);
