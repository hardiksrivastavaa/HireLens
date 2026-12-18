import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  ExternalLink,
  FileText,
  FolderOpen,
  History as HistoryIcon,
  Search,
  UserRound,
} from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import { listSaved } from '../api/comparisonApi.js';
import { getErrorMessage } from '../api/axios.js';
import { fromNow, scoreColor } from '../utils/format.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

const TABS = {
  jd: {
    label: 'Job descriptions',
    icon: Briefcase,
    noun: 'job description',
    search: 'Search by role, company or file',
    // Reuse this JD with a new resume
    action: 'Screen a new resume',
    to: (item) => `/compare?jdFrom=${item.id}`,
    usedText: (n) => `${n} ${n === 1 ? 'resume' : 'resumes'} screened`,
    bestText: 'Best candidate',
  },
  resume: {
    label: 'Resumes',
    icon: UserRound,
    noun: 'resume',
    search: 'Search by candidate, role or file',
    // Reuse this resume with a new JD
    action: 'Match to a new JD',
    to: (item) => `/compare?resumeFrom=${item.id}`,
    usedText: (n) => `Matched to ${n} ${n === 1 ? 'JD' : 'JDs'}`,
    bestText: 'Best match',
  },
};

function SkeletonCard() {
  return (
    <div className="card animate-pulse p-5">
      <div className="flex gap-3">
        <div className="size-10 rounded-lg bg-slate-100" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-2/3 rounded bg-slate-100" />
          <div className="h-3 w-1/3 rounded bg-slate-100" />
        </div>
      </div>
      <div className="mt-5 h-3 w-1/2 rounded bg-slate-100" />
      <div className="mt-5 h-9 rounded-lg bg-slate-100" />
    </div>
  );
}

function SavedCard({ item, tab }) {
  const config = TABS[tab];
  const Icon = config.icon;
  const isPasted = tab === 'jd' && !item.url;

  return (
    <article className="card flex flex-col p-5 transition hover:shadow-[var(--shadow-raised)]">
      <div className="flex items-start gap-3">
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${
            tab === 'jd' ? 'bg-violet-50 text-violet-600' : 'bg-brand-50 text-brand-600'
          }`}
        >
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-display text-[15px] font-semibold text-slate-900" title={item.title}>
            {item.title}
          </h3>
          {item.subtitle ? (
            <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-slate-500">
              {tab === 'jd' && <Building2 className="size-3.5 shrink-0" />}
              <span className="truncate">{item.subtitle}</span>
            </p>
          ) : (
            <p className="mt-0.5 text-sm text-slate-400">{tab === 'jd' ? 'Company not stated' : 'Role not stated'}</p>
          )}
        </div>
        <div className="shrink-0 text-right">
          <p className="font-display text-lg leading-none font-semibold" style={{ color: scoreColor(item.bestScore) }}>
            {item.bestScore}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">{config.bestText}</p>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
        <FileText className="size-3.5 shrink-0 text-slate-400" />
        <span className="min-w-0 flex-1 truncate" title={item.fileName}>
          {isPasted ? 'Pasted text' : item.fileName}
        </span>
        {item.url && (
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 font-medium text-brand-600 hover:text-brand-700"
            aria-label={`Open ${item.fileName}`}
          >
            Open <ExternalLink className="size-3" />
          </a>
        )}
      </div>

      <p className="mt-3 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
        <span className="font-medium text-slate-700">{config.usedText(item.uses)}</span>
        <span>· last used {fromNow(item.lastUsed)}</span>
      </p>

      <div className="mt-auto flex items-center gap-2 pt-4">
        <Link to={config.to(item)} className="btn btn-primary flex-1">
          {config.action} <ArrowRight className="size-4" />
        </Link>
        <Link
          to={item.uses > 1 ? `/history?search=${encodeURIComponent(item.title)}` : `/comparisons/${item.id}`}
          className="btn btn-secondary px-3"
          title={item.uses > 1 ? 'See these comparisons in History' : 'Open the comparison'}
          aria-label={item.uses > 1 ? 'See these comparisons in History' : 'Open the comparison'}
        >
          <HistoryIcon className="size-4" />
        </Link>
      </div>
    </article>
  );
}

export default function SavedDocuments() {
  useDocumentTitle('Saved documents');
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'resumes' ? 'resume' : 'jd';
  const config = TABS[tab];

  const [data, setData] = useState({ jd: null, resume: null });
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  // Load both lists once, so the tab counts are right away correct.
  useEffect(() => {
    let active = true;
    Promise.all([listSaved('jd'), listSaved('resume')])
      .then(([jd, resume]) => active && setData({ jd, resume }))
      .catch((err) => active && setError(getErrorMessage(err, 'Could not load your saved documents.')));
    return () => {
      active = false;
    };
  }, []);

  const items = data[tab];
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!items || !q) return items ?? [];
    return items.filter((item) => [item.title, item.subtitle, item.fileName].some((field) => field?.toLowerCase().includes(q)));
  }, [items, query]);

  function selectTab(next) {
    setQuery('');
    setParams(next === 'resume' ? { tab: 'resumes' } : {}, { replace: true });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Saved documents"
        description="Every job description and resume you have compared, ready to use again."
        actions={
          <Link to="/compare" className="btn btn-secondary">
            <FolderOpen className="size-4" /> New comparison
          </Link>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-lg bg-slate-100 p-1" role="tablist">
          {Object.entries(TABS).map(([key, { label, icon: Icon }]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => selectTab(key)}
              className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition ${
                tab === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="size-4" /> {label}
              {data[key] && (
                <span className={`rounded-full px-1.5 text-xs ${tab === key ? 'bg-brand-50 text-brand-700' : 'bg-slate-200 text-slate-600'}`}>
                  {data[key].length}
                </span>
              )}
            </button>
          ))}
        </div>

        {items?.length > 0 && (
          <div className="relative sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={config.search} className="input pl-9" />
          </div>
        )}
      </div>

      {error ? (
        <p className="card p-5 text-sm text-red-700">{error}</p>
      ) : !items ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((n) => (
            <SkeletonCard key={n} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
            <config.icon className="size-6" />
          </span>
          <h3 className="mt-4 text-base font-semibold text-slate-900">No saved {config.label.toLowerCase()} yet</h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Every {config.noun} you use in a comparison is saved here automatically.
          </p>
          <Link to="/compare" className="btn btn-primary mt-5">
            Start a comparison <ArrowRight className="size-4" />
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <p className="card p-8 text-center text-sm text-slate-500">No {config.label.toLowerCase()} match “{query}”.</p>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => (
            <SavedCard key={item.id} item={item} tab={tab} />
          ))}
        </div>
      )}
    </div>
  );
}
