import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import ComparisonList from '../components/ComparisonList.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { listComparisons } from '../api/comparisonApi.js';
import { getErrorMessage } from '../api/axios.js';
import useDebounce from '../hooks/useDebounce.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

const PAGE_SIZE = 10;
const DEFAULTS = { search: '', verdict: 'all', minScore: '0', maxScore: '100', sort: 'newest', page: '1' };

const VERDICTS = [
  ['all', 'All'],
  ['strong', 'Strong'],
  ['average', 'Average'],
  ['weak', 'Weak'],
];

const clampScore = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && value !== '' ? Math.min(100, Math.max(0, Math.round(n))) : fallback;
};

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

  const hasFilters =
    query.search || query.verdict !== 'all' || query.minScore !== 0 || query.maxScore !== 100;
  const { page, totalPages, total } = data.pagination;
  const noData = !loading && total === 0;

  function clearFilters() {
    setSearchInput('');
    setParams(query.sort !== 'newest' ? { sort: query.sort } : {}, { replace: true });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">History</h1>
        <p className="text-sm text-gray-500">All your saved comparisons.</p>
      </div>

      <div className="card space-y-4 p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by candidate name or job title"
            className="input pl-9"
            aria-label="Search comparisons"
          />
        </div>

        <div className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-end">
          <div>
            <span className="label">Verdict</span>
            <div className="inline-flex rounded-lg border border-gray-300 p-0.5" role="group" aria-label="Filter by verdict">
              {VERDICTS.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => updateParams({ verdict: value })}
                  aria-pressed={query.verdict === value}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                    query.verdict === value ? 'bg-brand-600 text-white' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="label">Score range</span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={100}
                defaultValue={query.minScore}
                key={`min-${query.minScore}`}
                onBlur={(event) => updateParams({ minScore: clampScore(event.target.value, 0) })}
                onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
                className="input w-20"
                aria-label="Minimum score"
              />
              <span className="text-gray-400">to</span>
              <input
                type="number"
                min={0}
                max={100}
                defaultValue={query.maxScore}
                key={`max-${query.maxScore}`}
                onBlur={(event) => updateParams({ maxScore: clampScore(event.target.value, 100) })}
                onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
                className="input w-20"
                aria-label="Maximum score"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sort" className="label">Sort</label>
            <select
              id="sort"
              value={query.sort}
              onChange={(event) => updateParams({ sort: event.target.value })}
              className="input w-auto"
            >
              <option value="newest">Newest first</option>
              <option value="score_desc">Score: high to low</option>
              <option value="score_asc">Score: low to high</option>
            </select>
          </div>

          {hasFilters && (
            <button type="button" onClick={clearFilters} className="btn btn-secondary md:ml-auto">
              <X className="size-4" /> Clear filters
            </button>
          )}
        </div>
      </div>

      <div className="card overflow-hidden">
        {noData ? (
          hasFilters ? (
            <EmptyState title="No matching comparisons" message="Try a different search or filter." showAction={false} />
          ) : (
            <EmptyState message="Run your first comparison to see it here." />
          )
        ) : (
          <>
            <ComparisonList items={data.comparisons} loading={loading} skeletonRows={PAGE_SIZE} />
            <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3 text-sm">
              <span className="text-gray-500">
                {loading ? 'Loading…' : `${total} comparison${total === 1 ? '' : 's'}`}
              </span>
              <div className="flex items-center gap-2">
                <button
                  className="btn btn-secondary px-2.5 py-1.5"
                  onClick={() => updateParams({ page: page - 1 }, false)}
                  disabled={loading || page <= 1}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <span className="text-gray-600">
                  Page {page} of {totalPages}
                </span>
                <button
                  className="btn btn-secondary px-2.5 py-1.5"
                  onClick={() => updateParams({ page: page + 1 }, false)}
                  disabled={loading || page >= totalPages}
                  aria-label="Next page"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
