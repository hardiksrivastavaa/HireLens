export default function StatCard({ label, value, icon: Icon, accent = 'text-brand-600 bg-brand-50', loading }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <span className={`flex size-11 shrink-0 items-center justify-center rounded-lg ${accent}`}>
        <Icon className="size-5" />
      </span>
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        {loading ? <div className="skeleton mt-1 h-7 w-12" /> : <p className="text-2xl font-semibold">{value}</p>}
      </div>
    </div>
  );
}
