import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import Avatar from './Avatar.jsx';
import VerdictBadge from './VerdictBadge.jsx';
import { formatDate, formatShortDate, fromNow, orDash, scoreColor } from '../utils/format.js';

/** Score number with a short bar under it. */
function ScoreCell({ score }) {
  return (
    <div className="w-16">
      <span className="font-display text-sm font-semibold text-slate-900">{score}</span>
      <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full" style={{ width: `${score}%`, background: scoreColor(score) }} />
      </div>
    </div>
  );
}

function SkeletonRows({ rows, compact }) {
  return Array.from({ length: rows }, (_, i) => (
    <tr key={i}>
      <td className="px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div className="skeleton size-8 rounded-full" />
          <div className="skeleton h-4 w-28" />
        </div>
      </td>
      {Array.from({ length: compact ? 3 : 5 }, (__, j) => (
        <td key={j} className="px-5 py-3.5"><div className="skeleton h-4 w-20" /></td>
      ))}
      <td />
    </tr>
  ));
}

/**
 * Table of comparisons on desktop, stacked rows on mobile.
 * Clicking a row opens its result page. `compact` hides the company column.
 */
export default function ComparisonList({ items, loading, skeletonRows = 5, compact = false }) {
  const navigate = useNavigate();
  const open = (id) => navigate(`/comparisons/${id}`);

  return (
    <>
      {/* Desktop / tablet */}
      <div className="hidden overflow-x-auto md:block">
        {/* Compact: fixed column widths so long names shorten with "…" instead of scrolling sideways */}
        <table className={`w-full text-left text-sm ${compact ? 'table-fixed' : ''}`}>
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/60 text-xs font-medium text-slate-500">
              <th className="px-5 py-3 font-medium">Candidate</th>
              {!compact && <th className="px-5 py-3 font-medium">Role</th>}
              {!compact && <th className="px-5 py-3 font-medium">Company</th>}
              <th className={`px-5 py-3 font-medium ${compact ? 'w-28' : ''}`}>Score</th>
              <th className={`px-5 py-3 font-medium ${compact ? 'w-40' : ''}`}>Verdict</th>
              <th className={`px-5 py-3 font-medium ${compact ? 'w-36' : ''}`}>Date</th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <SkeletonRows rows={skeletonRows} compact={compact} />
            ) : (
              items.map((item) => (
                <tr
                  key={item._id}
                  onClick={() => open(item._id)}
                  onKeyDown={(event) => event.key === 'Enter' && open(item._id)}
                  tabIndex={0}
                  className="group cursor-pointer transition-colors hover:bg-slate-50/80 focus:bg-brand-50/50 focus:outline-none"
                >
                  <td className="px-5 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={item.candidate?.name} />
                      <div className="min-w-0">
                        <p className={`font-medium text-slate-900 ${compact ? 'truncate' : 'whitespace-nowrap'}`}>{orDash(item.candidate?.name)}</p>
                        {/* The compact table shows the role under the name instead of in its own column */}
                        {compact && <p className="truncate text-xs text-slate-500" title={item.jd?.title}>{orDash(item.jd?.title)}</p>}
                      </div>
                    </div>
                  </td>
                  {!compact && <td className="max-w-56 truncate px-5 py-3.5 text-slate-700">{orDash(item.jd?.title)}</td>}
                  {!compact && <td className="px-5 py-3.5 text-slate-500">{orDash(item.jd?.company)}</td>}
                  <td className="px-5 py-3.5"><ScoreCell score={item.result.score} /></td>
                  <td className="px-5 py-3.5"><VerdictBadge verdict={item.result.verdict} /></td>
                  <td className="px-5 py-3.5 whitespace-nowrap text-slate-500" title={formatDate(item.createdAt)}>
                    {compact ? fromNow(item.createdAt) : formatShortDate(item.createdAt)}
                  </td>
                  <td className="pr-4 text-slate-300 group-hover:text-slate-500">
                    <ChevronRight className="size-4" />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile */}
      <ul className="divide-y divide-slate-100 md:hidden">
        {loading
          ? Array.from({ length: skeletonRows }, (_, i) => (
              <li key={i} className="flex items-center gap-3 p-4">
                <div className="skeleton size-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-4 w-1/2" />
                  <div className="skeleton h-3 w-2/3" />
                </div>
              </li>
            ))
          : items.map((item) => (
              <li key={item._id}>
                <button onClick={() => open(item._id)} className="flex w-full items-center gap-3 p-4 text-left active:bg-slate-50">
                  <Avatar name={item.candidate?.name} size="md" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-slate-900">{orDash(item.candidate?.name)}</span>
                    <span className="block truncate text-xs text-slate-500">
                      {orDash(item.jd?.title)}
                      {item.jd?.company ? ` · ${item.jd.company}` : ''}
                    </span>
                    <span className="mt-1.5 flex items-center gap-2">
                      <VerdictBadge verdict={item.result.verdict} />
                      <span className="text-xs text-slate-400">{fromNow(item.createdAt)}</span>
                    </span>
                  </span>
                  <span className="font-display text-2xl font-semibold" style={{ color: scoreColor(item.result.score) }}>
                    {item.result.score}
                  </span>
                </button>
              </li>
            ))}
      </ul>
    </>
  );
}
