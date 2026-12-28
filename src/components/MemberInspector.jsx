import { formatMoney } from "../services/splitEngine";

export default function MemberInspector({ member, currency, onClose }) {
  if (!member) return null;
  const { paidItems = [], sharedItems = [] } = member.details || {};
  const status = member.net > 0.01 ? "pos" : member.net < -0.01 ? "neg" : "even";

  return (
    <section className="rounded-2xl border border-indigo-500/60 bg-white p-5 shadow-sm dark:bg-[#0e131c]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold tracking-tight">
            {member.name} — Share Inspector
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Paid {formatMoney(member.paid, currency)} · Share {formatMoney(member.share, currency)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`tabular rounded-full px-3 py-1 text-xs font-bold ${
              status === "pos"
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                : status === "neg"
                ? "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            {status === "pos" && `Gets back +${formatMoney(member.net, currency)}`}
            {status === "neg" && `Owes -${formatMoney(Math.abs(member.net), currency)}`}
            {status === "even" && "Settled"}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold hover:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 dark:border-slate-700/80 dark:bg-slate-900">
          <span className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Paid Out ({paidItems.length})
          </span>
          {paidItems.length === 0 ? (
            <p className="text-xs text-slate-400">No direct payments recorded.</p>
          ) : (
            <ul className="divide-y divide-slate-200 text-xs dark:divide-slate-800">
              {paidItems.map((it) => (
                <li key={`${it.id}-paid`} className="flex items-center justify-between gap-2 py-1.5">
                  <span className="truncate">{it.title}</span>
                  <strong className="tabular font-semibold">{formatMoney(it.amount, currency)}</strong>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 dark:border-slate-700/80 dark:bg-slate-900">
          <span className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Included In Share ({sharedItems.length})
          </span>
          {sharedItems.length === 0 ? (
            <p className="text-xs text-slate-400">Not part of any split yet.</p>
          ) : (
            <ul className="divide-y divide-slate-200 text-xs dark:divide-slate-800">
              {sharedItems.map((it) => (
                <li key={`${it.id}-share`} className="flex items-center justify-between gap-2 py-1.5">
                  <span className="truncate">{it.title}</span>
                  <strong className="tabular font-semibold">{formatMoney(it.share, currency)}</strong>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}