import api from './axios.js';

/** Sends the JD (file or text) and the resume. The AI step can take up to ~45 s. */
export function createComparison({ jdFile, jdText, resumeFile }) {
  const form = new FormData();
  if (jdFile) form.append('jdFile', jdFile);
  else if (jdText) form.append('jdText', jdText);
  form.append('resumeFile', resumeFile);

  return api.post('/comparisons', form, { timeout: 150_000 }).then((res) => res.data.comparison);
}

export const listComparisons = (params) =>
  api.get('/comparisons', { params }).then((res) => res.data);

export const getStats = () => api.get('/comparisons/stats').then((res) => res.data);

export const getComparison = (id) =>
  api.get(`/comparisons/${id}`).then((res) => res.data.comparison);

export const deleteComparison = (id) => api.delete(`/comparisons/${id}`);
