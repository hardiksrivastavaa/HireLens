import { VERDICT_STYLES } from '../utils/format.js';

export default function VerdictBadge({ verdict, large = false }) {
  const style = VERDICT_STYLES[verdict]?.badge ?? 'bg-gray-100 text-gray-700 ring-gray-500/20';
  const size = large ? 'px-3 py-1 text-sm' : 'px-2 py-0.5 text-xs';

  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full font-medium ring-1 ring-inset ${style} ${size}`}>
      {verdict}
    </span>
  );
}
