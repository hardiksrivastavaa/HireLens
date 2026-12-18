import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, FileText, Loader2, Search } from 'lucide-react';
import { listSaved } from '../api/comparisonApi.js';
import { getErrorMessage } from '../api/axios.js';
import { fromNow } from '../utils/format.js';

const TEXT = {
  jd: { noun: 'job description', plural: 'job descriptions', search: 'Search by role or company' },
  resume: { noun: 'resume', plural: 'resumes', search: 'Search by candidate or role' },
};

/**
 * Lists the JDs or resumes used in earlier comparisons and lets the user pick one.
 * `value` is the id of the comparison whose document is reused.
 */
export default function SavedPicker({ kind, value, onChange, disabled }) {
  const text = TEXT[kind];
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    listSaved(kind)
      .then((list) => active && setItems(list))
      .catch((err) => active && setError(getErrorMessage(err, `Could not load your saved ${text.plural}.`)));
    return () => {
      active = false;
    };
  }, [kind, text.plural]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!items || !q) return items ?? [];
    return items.filter((item) => [item.title, item.subtitle, item.fileName].some((field) => field?.toLowerCase().includes(q)));
  }, [items, query]);

  if (error) return <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>;

  if (!items) {
    return (
      <div className="flex flex-1 items-center justify-center gap-2 py-10 text-sm text-slate-500">
        <Loader2 className="size-4 animate-spin" /> Loading saved {text.plural}…
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-6 py-10 text-center">
        <FileText className="size-8 text-slate-300" />
        <p className="mt-3 text-sm font-medium text-slate-900">No saved {text.plural} yet</p>
        <p className="mt-1 max-w-xs text-xs text-slate-500">
          Every {text.noun} you use in a comparison is saved here, ready to compare again.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-3">
      {items.length > 4 && (
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={text.search}
            className="input pl-9"
            disabled={disabled}
          />
        </div>
      )}

      <ul className="max-h-72 space-y-2 overflow-y-auto pr-1" role="radiogroup" aria-label={`Saved ${text.plural}`}>
        {filtered.map((item) => {
          const selected = item.ids.includes(value);
          return (
            <li key={item.id}>
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={disabled}
                onClick={() => onChange(selected ? null : item.id)}
                className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                  selected
                    ? 'border-brand-500 bg-brand-50/60 ring-2 ring-brand-500/15'
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span
                  className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border ${
                    selected ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white'
                  }`}
                >
                  {selected && <Check className="size-3" strokeWidth={3} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-slate-900">{item.title}</span>
                  {item.subtitle && <span className="block truncate text-xs text-slate-600">{item.subtitle}</span>}
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400">
                    {item.fileName && <span className="max-w-full truncate">{item.fileName}</span>}
                    <span>· used {item.uses === 1 ? 'once' : `${item.uses} times`}</span>
                    <span>· {fromNow(item.lastUsed)}</span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
        {filtered.length === 0 && <li className="py-6 text-center text-sm text-slate-500">No match for “{query}”.</li>}
      </ul>

      {value && !items.some((item) => item.ids.includes(value)) && (
        <p className="text-xs text-slate-500">
          Using the {text.noun} from{' '}
          <Link to={`/comparisons/${value}`} className="font-medium text-brand-600 hover:underline">
            this comparison
          </Link>
          .
        </p>
      )}
    </div>
  );
}
