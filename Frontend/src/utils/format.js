import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

export const formatDate = (date) => dayjs(date).format('D MMM YYYY, h:mm A');
export const formatShortDate = (date) => dayjs(date).format('D MMM YYYY');
export const fromNow = (date) => dayjs(date).fromNow();

export function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Colours per verdict: Strong = green, Average = amber, Weak = red. */
export const VERDICT_STYLES = {
  'Strong Match': { badge: 'bg-green-100 text-green-800 ring-green-600/20', hex: '#16a34a' },
  'Average Match': { badge: 'bg-amber-100 text-amber-800 ring-amber-600/20', hex: '#d97706' },
  'Weak Match': { badge: 'bg-red-100 text-red-800 ring-red-600/20', hex: '#dc2626' },
};

export const scoreColor = (score) => {
  if (score >= 75) return VERDICT_STYLES['Strong Match'].hex;
  if (score >= 50) return VERDICT_STYLES['Average Match'].hex;
  return VERDICT_STYLES['Weak Match'].hex;
};

/** "2 to 4 yrs", "3+ yrs", "Up to 5 yrs" or "Not specified". */
export function formatExperienceRange(min, max) {
  const hasMin = min !== null && min !== undefined;
  const hasMax = max !== null && max !== undefined;
  if (hasMin && hasMax) return min === max ? `${min} yrs` : `${min} to ${max} yrs`;
  if (hasMin) return `${min}+ yrs`;
  if (hasMax) return `Up to ${max} yrs`;
  return 'Not specified';
}

export const formatYears = (years) =>
  years === null || years === undefined ? 'Unknown' : `${Number(years.toFixed(1))} yrs`;

export const EXPERIENCE_FIT_LABELS = {
  match: 'Within range',
  under: 'Below the required range',
  over: 'Well above the range',
  not_required: 'No requirement in the JD',
};

export const QUALIFICATION_FIT_LABELS = {
  meets: 'Meets the requirement',
  related: 'Related qualification',
  does_not_meet: 'Does not meet',
  not_required: 'Not required',
};

export const orDash = (value) => (value === null || value === undefined || value === '' ? '—' : value);
