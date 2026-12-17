import { VERDICT_STYLES } from '../utils/format.js';

export default function VerdictBadge({ verdict, large = false }) {
  const style = VERDICT_STYLES[verdict] ?? { badge: 'bg-slate-100 text-slate-700 ring-slate-500/20', dot: 'bg-slate-400' };
  const size = large ? 'px-3 py-1 text-sm' : '';

  return (
    <span className={`badge ${style.badge} ${size}`}>
      <span className={`size-1.5 rounded-full ${style.dot}`} />
      {verdict}
    </span>
  );
}
