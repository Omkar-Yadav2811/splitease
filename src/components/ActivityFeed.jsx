import { useMemo, useState } from "react";
import { CATEGORIES } from "../data/sampleTrip";
import { formatMoney, getAvatarStyle } from "../services/splitEngine";
import SelectMenu from "./SelectMenu";

function getInitial(name = "") {
  return name.trim().slice(0, 1).toUpperCase() || "?";
}

export default function ActivityFeed({
  expenses,
  members,
  currency,
  compact = false,
  onDeleteExpense,
}) {
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [kindFilter, setKindFilter] = useState("all"); // "all" | "bills" | "settled"

  const memberName = (id) => members.find((m) => m.id === id)?.name || "Member";

  const filterOptions = useMemo(
    () => [
      { value: "all", label: "All Categories" },
      ...CATEGORIES.map((c) => ({
        value: c.id,
        label: c.label,
        dotColor: c.color,
      })),
    ],
    []
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((exp) => {
      if (kindFilter === "bills" && exp.isSettlement) return false;
      if (kindFilter === "settled" && !exp.isSettlement) return false;
      if (catFilter !== "all" && exp.category !== catFilter) return false;
      if (!q) return true;
      return (
        exp.title.toLowerCase().includes(q) ||
        memberName(exp.paidBy).toLowerCase().includes(q) ||
        (exp.customCategory || "").toLowerCase().includes(q)
      );
    });
  }, [expenses, search, catFilter, kindFilter, members]);

  return (
    <section
      className={`rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0e131c] ${
        compact ? "p-3.5" : "p-5"
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold tracking-tight">Activity Ledger</h2>

        <div className="no-print flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            {[
              { id: "all", label: "All" },
              { id: "bills", label: "Bills" },
              { id: "settled", label: "Settled" },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setKindFilter(pill.id)}
                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                  kindFilter === pill.id
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <span className="tabular rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {filtered.length} item{filtered.length === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      <div className="no-print mb-3 flex flex-wrap items-center gap-2">
        <input
          type="text"
          placeholder="Search expense or member..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-w-[160px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
        />
        <SelectMenu
          ariaLabel="Filter by category"
          value={catFilter}
          options={filterOptions}
          onChange={setCatFilter}
          size="sm"
          menuClassName="w-48"
          align="right"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          No matching items for this filter. Try switching to All or adding an expense.
        </div>
      ) : (
        <div className={compact ? "space-y-1.5" : "space-y-2.5"}>
          {filtered.map((exp) => {
            const baseCat = CATEGORIES.find((c) => c.id === exp.category) || {
              label: "Other",
              color: "#ec4899",
            };
            const cat =
              exp.category === "other" && (exp.customCategory || "").trim()
                ? { ...baseCat, label: exp.customCategory.trim() }
                : baseCat;
            const payerName = memberName(exp.paidBy);

            return (
              <article
                key={exp.id}
                className={`flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-slate-700 ${
                  compact ? "px-3 py-2" : "px-3.5 py-2.5"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ background: exp.isSettlement ? "#10b981" : cat.color }}
                    />
                    <h3 className="truncate text-sm font-semibold">{exp.title}</h3>
                    {exp.isSettlement && (
                      <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                        Settled
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span
                      className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border text-[9px] font-bold ${getAvatarStyle(
                        payerName
                      )}`}
                    >
                      {getInitial(payerName)}
                    </span>
                    <span className="truncate">
                      Paid by <b className="text-slate-700 dark:text-slate-200">{payerName}</b>
                      {!exp.isSettlement && (
                        <>
                          {" "}
                          · {cat.label} · {exp.splitMode || "equal"}
                        </>
                      )}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="tabular text-sm font-bold text-slate-900 dark:text-white">
                    {formatMoney(exp.amount, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteExpense(exp.id)}
                    title="Remove expense"
                    className="no-print rounded-lg px-1.5 py-1 text-xs text-slate-400 transition hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/15"
                    aria-label={`Delete ${exp.title}`}
                  >
                    ×
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}