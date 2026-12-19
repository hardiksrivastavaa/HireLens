import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Chart from 'react-apexcharts';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import { ArrowRight, Briefcase, Files, Gauge, Plus, ThumbsDown, ThumbsUp, Scale, Upload, ScanSearch, FileCheck2, UserRound } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ComparisonList from '../components/ComparisonList.jsx';
import { getStats } from '../api/comparisonApi.js';
import { getErrorMessage } from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import { VERDICT_STYLES } from '../utils/format.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

const VERDICTS = [
  { key: 'strong', label: 'Strong Match', range: '75–100' },
  { key: 'average', label: 'Average Match', range: '50–74' },
  { key: 'weak', label: 'Weak Match', range: '0–49' },
];

const STEPS = [
  { icon: Upload, title: 'Add the job description', text: 'Upload a PDF, DOCX or TXT, or paste the text.' },
  { icon: FileCheck2, title: 'Upload the resume', text: 'One PDF or DOCX resume per comparison.' },
  { icon: ScanSearch, title: 'Get an explainable score', text: 'Every JD skill checked, with resume evidence.' },
];

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function VerdictBreakdown({ counts, total }) {
  const options = {
    labels: VERDICTS.map((v) => v.label),
    colors: VERDICTS.map((v) => VERDICT_STYLES[v.label].hex),
    legend: { show: false },
    dataLabels: { enabled: false },
    stroke: { width: 3, colors: ['#fff'] },
    tooltip: { y: { formatter: (value) => `${value} comparison${value === 1 ? '' : 's'}` } },
    states: { hover: { filter: { type: 'darken', value: 0.9 } } },
    chart: { fontFamily: 'Inter Variable, sans-serif', animations: { speed: 500 } },
    plotOptions: {
      pie: {
        expandOnClick: false,
        donut: {
          size: '74%',
          labels: {
            show: true,
            name: { offsetY: 18, fontSize: '12px', color: '#64748b' },
            value: { offsetY: -14, fontSize: '28px', fontWeight: 600, fontFamily: 'Poppins, sans-serif', color: '#0f172a' },
            total: { show: true, label: 'Comparisons', fontSize: '12px', color: '#64748b' },
          },
        },
      },
    },
  };

  return (
    <>
      <Chart type="donut" series={VERDICTS.map((v) => counts[v.key])} options={options} height={230} />
      <ul className="mt-4 space-y-2.5">
        {VERDICTS.map((v) => {
          const count = counts[v.key];
          const pct = total ? Math.round((count / total) * 100) : 0;
          return (
            <li key={v.key} className="flex items-center gap-3 text-sm">
              <span className={`size-2.5 rounded-full ${VERDICT_STYLES[v.label].dot}`} />
              <span className="flex-1 text-slate-600">
                {v.label} <span className="text-xs text-slate-400">({v.range})</span>
              </span>
              <span className="font-medium text-slate-900">{count}</span>
              <span className="w-10 text-right text-xs text-slate-400">{pct}%</span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function GettingStarted() {
  return (
    <div className="card overflow-hidden">
      <div className="grid lg:grid-cols-5">
        <div className="relative overflow-hidden bg-brand-950 p-8 lg:col-span-2">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgb(53_103_246/0.55),transparent_65%)]" />
          <div className="relative">
            <p className="eyebrow text-brand-300">Get started</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">Screen your first candidate</h2>
            <p className="mt-2 text-sm leading-relaxed text-brand-100/80">
              Compare one resume against one job description and get a match score you can explain.
            </p>
            <Link to="/compare" className="btn mt-6 bg-white text-brand-700 shadow-sm hover:bg-brand-50">
              <Plus className="size-4" /> New Comparison
            </Link>
          </div>
        </div>
        <ol className="grid gap-px bg-slate-100 sm:grid-cols-3 lg:col-span-3">
          {STEPS.map(({ icon: Icon, title, text }, index) => (
            <li key={title} className="bg-white p-6">
              <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <Icon className="size-[18px]" />
                </span>
                <span className="font-display text-xs font-semibold text-slate-400">STEP {index + 1}</span>
              </div>
              <p className="mt-4 text-sm font-semibold text-slate-900">{title}</p>
              <p className="mt-1 text-sm text-slate-500">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export default function Dashboard() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getStats()
      .then(setData)
      .catch((error) => toast.error(getErrorMessage(error, 'Could not load dashboard')))
      .finally(() => setLoading(false));
  }, []);

  const stats = data?.stats;
  const total = stats?.total ?? 0;
  const counts = stats?.verdictCounts ?? { strong: 0, average: 0, weak: 0 };
  const saved = stats?.savedCounts ?? { resumes: 0, jds: 0 };
  const share = (n) => (total ? Math.round((n / total) * 100) : 0);
  const isEmpty = !loading && total === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={dayjs().format('dddd, D MMMM')}
        title={`${greeting()}, ${user?.name?.split(' ')[0] ?? ''}`}
        description="Here is an overview of the candidates you have screened."
        actions={
          <Link to="/compare" className="btn btn-primary md:hidden">
            <Plus className="size-4" /> New Comparison
          </Link>
        }
      />

      {/* Overview: totals and the saved documents */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="col-span-2 lg:col-span-1">
          <StatCard label="Comparisons" value={total} hint="All time" icon={Files} loading={loading} to="/history" linkLabel="View all comparisons" />
        </div>
        <div className="col-span-2 lg:col-span-1">
          <StatCard label="Average score" value={stats?.averageScore ?? 0} suffix="/100" share={stats?.averageScore ?? 0} icon={Gauge} loading={loading} />
        </div>
        <StatCard label="Resumes" value={saved.resumes} hint="Saved to reuse" icon={UserRound} accent="bg-sky-50 text-sky-600" loading={loading} to="/resumes" linkLabel="View saved resumes" />
        <StatCard label="Job descriptions" shortLabel="JDs" value={saved.jds} hint="Saved to reuse" icon={Briefcase} accent="bg-violet-50 text-violet-600" loading={loading} to="/job-descriptions" linkLabel="View saved job descriptions" />
      </div>

      {/* Verdicts */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard label="Strong" value={counts.strong} share={share(counts.strong)} hint={`${share(counts.strong)}% of total`} icon={ThumbsUp} accent="bg-emerald-50 text-emerald-600" bar="bg-emerald-500" loading={loading} to="/history?verdict=strong" linkLabel="View strong matches" />
        <StatCard label="Average" value={counts.average} share={share(counts.average)} hint={`${share(counts.average)}% of total`} icon={Scale} accent="bg-amber-50 text-amber-600" bar="bg-amber-500" loading={loading} to="/history?verdict=average" linkLabel="View average matches" />
        <div className="col-span-2 lg:col-span-1">
          <StatCard label="Weak" value={counts.weak} share={share(counts.weak)} hint={`${share(counts.weak)}% of total`} icon={ThumbsDown} accent="bg-rose-50 text-rose-600" bar="bg-rose-500" loading={loading} to="/history?verdict=weak" linkLabel="View weak matches" />
        </div>
      </div>

      {isEmpty ? (
        <>
          <GettingStarted />
          <div className="card">
            <EmptyState message="Your screened candidates will appear here." showAction={false} />
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="card overflow-hidden lg:col-span-2">
            <div className="card-header">
              <div>
                <h2 className="card-title">Recent comparisons</h2>
                <p className="text-xs text-slate-500">Your 5 latest screenings</p>
              </div>
              <Link to="/history" className="btn btn-ghost px-2.5 text-brand-600 hover:text-brand-700">
                View all <ArrowRight className="size-4" />
              </Link>
            </div>
            <ComparisonList items={data?.recent ?? []} loading={loading} skeletonRows={5} compact />
          </section>

          <section className="card p-5">
            <h2 className="card-title">Verdict breakdown</h2>
            <p className="text-xs text-slate-500">Share of each verdict across all comparisons</p>
            <div className="mt-4">
              {loading ? (
                <div className="space-y-4">
                  <div className="skeleton mx-auto size-44 rounded-full" />
                  <div className="skeleton h-4 w-full" />
                  <div className="skeleton h-4 w-full" />
                </div>
              ) : (
                <VerdictBreakdown counts={counts} total={total} />
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
