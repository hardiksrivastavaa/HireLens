import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowDownUp, ChevronLeft, ChevronRight, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import ComparisonList from '../components/ComparisonList.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { listComparisons } from '../api/comparisonApi.js';
import { getErrorMessage } from '../api/axios.js';
import { VERDICT_STYLES } from '../utils/format.js';
import useDebounce from '../hooks/useDebounce.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

const PAGE_SIZE = 10;
const DEFAULTS = { search: '', verdict: 'all', minScore: '0', maxScore: '100', sort: 'newest', page: '1' };

const VERDICTS = [
  { value: 'all', label: 'All' },
  { value: 'strong', label: 'Strong', dot: VERDICT_STYLES['Strong Match'].dot },
  { value: 'average', label: 'Average', dot: VERDICT_STYLES['Average Match'].dot },
  { value: 'weak', label: 'Weak', dot: VERDICT_STYLES['Weak Match'].dot },
];

const clampScore = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && value !== '' ? Math.min(100, Math.max(0, Math.round(n))) : fallback;
};

/** Page numbers with gaps, e.g. 1 … 4 5 6 … 12. */
function pageList(page, totalPages) {
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const result = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) result.push('…');
    result.push(p);
  });
  return result;
}

function ScoreInput({ label, value, fallback, onCommit }) {
  return (
    <input
      type="number"
      min={0}
      max={100}
      defaultValue={value}
      key={`${label}-${value}`}
      onBlur={(event) => onCommit(clampScore(event.target.value, fallback))}
      onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
      className="input w-[4.5rem] py-2 text-center"
      aria-label={label}
    />
  );
}

export default function History() {
  useDocumentTitle('History');
  // Filters live in the URL so the back button and links keep them.
  const [params, setParams] = useSearchParams();
  const get = (key) => params.get(key) ?? DEFAULTS[key];

  const [searchInput, setSearchInput] = useState(get('search'));
  const debouncedSearch = useDebounce(searchInput.trim());

  const [data, setData] = useState({ comparisons: [], pagination: { page: 1, totalPages: 1, total: 0 } });
  const [loading, setLoading] = useState(true);

  function updateParams(changes, resetPage = true) {
    const next = new URLSearchParams(params);
    Object.entries({ ...changes, ...(resetPage ? { page: '1' } : {}) }).forEach(([key, value]) => {
      if (String(value) === DEFAULTS[key]) next.delete(key);
      else next.set(key, String(value));
    });
    setParams(next, { replace: true });
  }

  useEffect(() => {
    if (debouncedSearch !== get('search')) updateParams({ search: debouncedSearch });
  }, [debouncedSearch]);

  const query = {
    search: get('search'),
    verdict: get('verdict'),
    minScore: clampScore(get('minScore'), 0),
    maxScore: clampScore(get('maxScore'), 100),
    sort: get('sort'),
    page: Number(get('page')) || 1,
    limit: PAGE_SIZE,
  };
  const queryKey = JSON.stringify(query);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listComparisons(JSON.parse(queryKey))
      .then((result) => !cancelled && setData(result))
      .catch((error) => !cancelled && toast.error(getErrorMessage(error, 'Could not load history')))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [queryKey]);

  const hasFilters = query.search || query.verdict !== 'all' || query.minScore !== 0 || query.maxScore !== 100;
  const { page, totalPages, total } = data.pagination;
  const noData = !loading && total === 0;
  const firstRow = (page - 1) * PAGE_SIZE + 1;
  const lastRow = Math.min(page * PAGE_SIZE, total);

  function clearFilters() {
    setSearchInput('');
    setParams(query.sort !== 'newest' ? { sort: query.sort } : {}, { replace: true });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="History"
        description="Every comparison you have run, saved automatically."
        actions={
          <Link to="/compare" className="btn btn-primary md:hidden">
            <Plus className="size-4" /> New Comparison
          </Link>
        }
      />

      <div className="card overflow-hidden">
        {/* Toolbar */}
        <div className="space-y-4 border-b border-slate-100 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by candidate name or job title…"
                className="input pl-9"
                aria-label="Search comparisons"
              />
            </div>
            <div className="flex items-center gap-2">
              <ArrowDownUp className="size-4 shrink-0 text-slate-400" />
              <select
                value={query.sort}
                onChange={(event) => updateParams({ sort: event.target.value })}
                className="input w-full py-2.5 lg:w-48"
                aria-label="Sort"
              >
                <option value="newest">Newest first</option>
                <option value="score_desc">Score: high to low</option>
                <option value="score_asc">Score: low to high</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="inline-flex w-full rounded-lg bg-slate-100 p-1 sm:w-auto" role="group" aria-label="Filter by verdict">
              {VERDICTS.map(({ value, label, dot }) => {
                const active = query.verdict === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => updateParams({ verdict: value })}
                    aria-pressed={active}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition sm:flex-none ${
                      active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {dot && <span className={`size-1.5 rounded-full ${dot}`} />}
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-sm text-slate-500">
              <SlidersHorizontal className="size-4 text-slate-400" />
              <span>Score</span>
              <ScoreInput label="Minimum score" value={query.minScore} fallback={0} onCommit={(v) => updateParams({ minScore: v })} />
              <span className="text-slate-300">–</span>
              <ScoreInput label="Maximum score" value={query.maxScore} fallback={100} onCommit={(v) => updateParams({ maxScore: v })} />
            </div>

            {hasFilters && (
              <button type="button" onClick={clearFilters} className="btn btn-ghost px-2.5 sm:ml-auto">
                <X className="size-4" /> Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Results */}
        {noData ? (
          hasFilters ? (
            <EmptyState title="No matching comparisons" message="Try a different search, verdict or score range." showAction={false} />
          ) : (
            <EmptyState message="Run your first comparison and it will be saved here." />
          )
        ) : (
          <>
            <ComparisonList items={data.comparisons} loading={loading} skeletonRows={PAGE_SIZE} />
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 text-sm sm:flex-row">
              <span className="text-slate-500">
                {loading ? (
                  'Loading…'
                ) : (
                  <>
                    Showing <span className="font-medium text-slate-900">{firstRow}–{lastRow}</span> of{' '}
                    <span className="font-medium text-slate-900">{total}</span>
                  </>
                )}
              </span>
              <nav className="flex items-center gap-1" aria-label="Pagination">
                <button
                  className="btn-icon"
                  onClick={() => updateParams({ page: page - 1 }, false)}
                  disabled={loading || page <= 1}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="size-4" />
                </button>
                {pageList(page, totalPages).map((p, i) =>
                  p === '…' ? (
                    <span key={`gap-${i}`} className="px-1 text-slate-400">…</span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => updateParams({ page: p }, false)}
                      aria-current={p === page ? 'page' : undefined}
                      className={`size-9 rounded-lg text-sm font-medium transition ${
                        p === page ? 'bg-brand-600 text-white shadow-[var(--shadow-brand)]' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {p}
                    </button>
                  ),
                )}
                <button
                  className="btn-icon"
                  onClick={() => updateParams({ page: page + 1 }, false)}
                  disabled={loading || page >= totalPages}
                  aria-label="Next page"
                >
                  <ChevronRight className="size-4" />
                </button>
              </nav>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
