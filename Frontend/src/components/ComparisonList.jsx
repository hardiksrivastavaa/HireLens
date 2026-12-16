import { useNavigate } from 'react-router-dom';
import VerdictBadge from './VerdictBadge.jsx';
import { formatShortDate, orDash, scoreColor } from '../utils/format.js';

function SkeletonRows({ rows }) {
  return Array.from({ length: rows }, (_, i) => (
    <tr key={i}>
      {Array.from({ length: 6 }, (__, j) => (
        <td key={j} className="px-4 py-3.5">
          <div className="skeleton h-4 w-full max-w-32" />
        </td>
      ))}
    </tr>
  ));
}

/**
 * Table of comparisons on desktop, stacked cards on mobile.
 * Clicking a row opens its result page.
 */
export default function ComparisonList({ items, loading, skeletonRows = 5 }) {
  const navigate = useNavigate();
  const open = (id) => navigate(`/comparisons/${id}`);

  return (
    <>
      {/* Desktop / tablet */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-4 py-3 font-medium">Candidate</th>
              <th className="px-4 py-3 font-medium">Job title</th>
              <th className="px-4 py-3 font-medium">Company</th>
              <th className="px-4 py-3 font-medium">Score</th>
              <th className="px-4 py-3 font-medium">Verdict</th>
              <th className="px-4 py-3 font-medium">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <SkeletonRows rows={skeletonRows} />
            ) : (
              items.map((item) => (
                <tr
                  key={item._id}
                  onClick={() => open(item._id)}
                  onKeyDown={(event) => event.key === 'Enter' && open(item._id)}
                  tabIndex={0}
                  className="cursor-pointer hover:bg-gray-50 focus:bg-brand-50 focus:outline-none"
                >
                  <td className="px-4 py-3.5 font-medium text-gray-900">{orDash(item.candidate?.name)}</td>
                  <td className="px-4 py-3.5 text-gray-700">{orDash(item.jd?.title)}</td>
                  <td className="px-4 py-3.5 text-gray-500">{orDash(item.jd?.company)}</td>
                  <td className="px-4 py-3.5 font-semibold" style={{ color: scoreColor(item.result.score) }}>
                    {item.result.score}
                  </td>
                  <td className="px-4 py-3.5"><VerdictBadge verdict={item.result.verdict} /></td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-gray-500">{formatShortDate(item.createdAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile */}
      <ul className="divide-y divide-gray-100 md:hidden">
        {loading
          ? Array.from({ length: skeletonRows }, (_, i) => (
              <li key={i} className="space-y-2 p-4">
                <div className="skeleton h-4 w-1/2" />
                <div className="skeleton h-3 w-2/3" />
              </li>
            ))
          : items.map((item) => (
              <li key={item._id}>
                <button onClick={() => open(item._id)} className="flex w-full items-center gap-3 p-4 text-left hover:bg-gray-50">
                  <span className="text-xl font-bold" style={{ color: scoreColor(item.result.score) }}>
                    {item.result.score}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{orDash(item.candidate?.name)}</span>
                    <span className="block truncate text-xs text-gray-500">
                      {orDash(item.jd?.title)}
                      {item.jd?.company ? ` · ${item.jd.company}` : ''} · {formatShortDate(item.createdAt)}
                    </span>
                  </span>
                  <VerdictBadge verdict={item.result.verdict} />
                </button>
              </li>
            ))}
      </ul>
    </>
  );
}
