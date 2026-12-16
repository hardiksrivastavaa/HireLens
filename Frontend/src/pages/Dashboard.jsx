import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Chart from 'react-apexcharts';
import toast from 'react-hot-toast';
import { BarChart3, FilePlus2, Files, ThumbsDown, ThumbsUp, Scale } from 'lucide-react';
import StatCard from '../components/StatCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ComparisonList from '../components/ComparisonList.jsx';
import { getStats } from '../api/comparisonApi.js';
import { getErrorMessage } from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import { VERDICT_STYLES } from '../utils/format.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

function VerdictDonut({ counts }) {
  const series = [counts.strong, counts.average, counts.weak];
  const options = {
    labels: ['Strong Match', 'Average Match', 'Weak Match'],
    colors: [VERDICT_STYLES['Strong Match'].hex, VERDICT_STYLES['Average Match'].hex, VERDICT_STYLES['Weak Match'].hex],
    legend: { position: 'bottom', fontFamily: 'Inter Variable, sans-serif' },
    dataLabels: { enabled: false },
    stroke: { width: 2 },
    chart: { fontFamily: 'Inter Variable, sans-serif' },
    plotOptions: {
      pie: {
        donut: {
          size: '68%',
          labels: { show: true, total: { show: true, label: 'Total', fontSize: '13px' } },
        },
      },
    },
  };
  return <Chart type="donut" series={series} options={options} height={280} />;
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
  const recent = data?.recent ?? [];
  const isEmpty = !loading && stats?.total === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Hi, {user?.name?.split(' ')[0]}</h1>
          <p className="text-sm text-gray-500">Here is how your screened candidates look.</p>
        </div>
        <Link to="/compare" className="btn btn-primary">
          <FilePlus2 className="size-4" />
          New Comparison
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total comparisons" value={stats?.total ?? 0} icon={Files} loading={loading} />
        <StatCard label="Average score" value={stats?.averageScore ?? 0} icon={BarChart3} loading={loading} />
        <StatCard label="Strong" value={stats?.verdictCounts.strong ?? 0} icon={ThumbsUp} accent="bg-green-50 text-green-600" loading={loading} />
        <StatCard label="Average" value={stats?.verdictCounts.average ?? 0} icon={Scale} accent="bg-amber-50 text-amber-600" loading={loading} />
        <StatCard label="Weak" value={stats?.verdictCounts.weak ?? 0} icon={ThumbsDown} accent="bg-red-50 text-red-600" loading={loading} />
      </div>

      {isEmpty ? (
        <div className="card">
          <EmptyState message="Upload a job description and a resume to get your first match score." />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="card p-5">
            <h2 className="mb-2 font-semibold">Verdicts</h2>
            {loading ? (
              <div className="skeleton mx-auto mt-6 size-48 rounded-full" />
            ) : (
              <VerdictDonut counts={stats.verdictCounts} />
            )}
          </section>

          <section className="card overflow-hidden lg:col-span-2">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
              <h2 className="font-semibold">Recent comparisons</h2>
              <Link to="/history" className="text-sm font-medium text-brand-600 hover:underline">View all</Link>
            </div>
            <ComparisonList items={recent} loading={loading} skeletonRows={5} />
          </section>
        </div>
      )}
    </div>
  );
}
