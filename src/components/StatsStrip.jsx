import { formatMoney } from "../services/splitEngine";

export default function StatsStrip({
  totalSpend,
  unsettledTotal,
  memberCount,
  expenseCount,
  currency,
  categoryBreakdown,
}) {
  const avg = memberCount > 0 ? totalSpend / memberCount : 0;
  const topCat = categoryBreakdown[0];

  return (
    <section className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0e131c]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Total Group Spend
          </span>
          <strong className="tabular mt-1 block text-2xl font-bold tracking-tight">
            {formatMoney(totalSpend, currency)}
          </strong>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {expenseCount} shared bills recorded
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0e131c]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Average Per Member
          </span>
          <strong className="tabular mt-1 block text-2xl font-bold tracking-tight">
            {formatMoney(avg, currency)}
          </strong>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Across {memberCount} active people
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0e131c]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Remaining to Settle
          </span>
          <strong
            className={`tabular mt-1 block text-2xl font-bold tracking-tight ${
              unsettledTotal === 0
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-indigo-600 dark:text-indigo-400"
            }`}
          >
            {unsettledTotal === 0 ? "All Settled" : formatMoney(unsettledTotal, currency)}
          </strong>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {unsettledTotal === 0 ? "Every balance is at zero" : "Minimum simplified flow"}
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0e131c]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Top Spend Category
          </span>
          <strong className="mt-1 block truncate text-2xl font-bold tracking-tight">
            {topCat ? topCat.label : "—"}
          </strong>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {topCat ? `${formatMoney(topCat.value, currency)} (${topCat.pct}%)` : "Add expenses to see breakdown"}
          </span>
        </div>
      </div>

      {categoryBreakdown.length > 0 && (
        <div className="rounded-xl border border-slate-200/80 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#0e131c]">
          <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            {categoryBreakdown.map((c) => (
              <div
                key={c.id}
                className="h-full transition-all duration-300"
                style={{ width: `${Math.max(c.pct, 4)}%`, background: c.color }}
                title={`${c.label}: ${formatMoney(c.value, currency)}`}
              />
            ))}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
            {categoryBreakdown.map((c) => (
              <span key={c.id} className="inline-flex items-center gap-1.5">
                <i className="h-2 w-2 rounded-full" style={{ background: c.color }} />
                {c.label} <b className="tabular font-semibold text-slate-900 dark:text-slate-100">{c.pct}%</b>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}