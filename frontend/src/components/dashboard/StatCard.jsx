export function StatCard({ title, value, subtitle, icon: Icon, accent = 'default' }) {
  const accentStyles = {
    default: 'bg-slate-100 text-slate-700',
    red: 'bg-[#FEF2F2] text-[#C62828]',
    green: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
  };

  return (
    <div className="card-surface p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">{title}</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[#1F2937]">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-[#64748B]">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`rounded-lg p-2.5 ${accentStyles[accent] || accentStyles.default}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
