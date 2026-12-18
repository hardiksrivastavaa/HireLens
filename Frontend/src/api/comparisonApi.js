import api from './axios.js';

/**
 * Sends the JD (file, text or a saved one) and the resume (file or a saved one).
 * jdFromId / resumeFromId reuse the JD / resume of an earlier comparison.
 * The AI step can take up to ~45 s.
 */
export function createComparison({ jdFile, jdText, jdFromId, resumeFile, resumeFromId }) {
  const form = new FormData();
  if (jdFromId) form.append('jdFromId', jdFromId);
  else if (jdFile) form.append('jdFile', jdFile);
  else if (jdText) form.append('jdText', jdText);

  if (resumeFromId) form.append('resumeFromId', resumeFromId);
  else form.append('resumeFile', resumeFile);

  return api.post('/comparisons', form, { timeout: 150_000 }).then((res) => res.data.comparison);
}

/** The JDs (kind "jd") or resumes (kind "resume") from earlier comparisons. */
export const listSaved = (kind) =>
  api.get('/comparisons/saved', { params: { kind } }).then((res) => res.data.items);

export const listComparisons = (params) =>
  api.get('/comparisons', { params }).then((res) => res.data);

export const getStats = () => api.get('/comparisons/stats').then((res) => res.data);

export const getComparison = (id) =>
  api.get(`/comparisons/${id}`).then((res) => res.data.comparison);

export const deleteComparison = (id) => api.delete(`/comparisons/${id}`);
