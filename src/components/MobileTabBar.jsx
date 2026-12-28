export default function MobileTabBar({ activeTab, onChangeTab, settlementCount, expenseCount }) {
  const tabs = [
    { id: "add", label: "Add", badge: null },
    { id: "settle", label: "Settle", badge: settlementCount > 0 ? settlementCount : null },
    { id: "ledger", label: "Ledger", badge: expenseCount > 0 ? expenseCount : null },
  ];

  return (
    <nav
      aria-label="Mobile sections"
      className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/90 bg-white/95 backdrop-blur-xl lg:hidden dark:border-slate-800/90 dark:bg-[#0e131c]/95"
    >
      <div className="mx-auto grid max-w-md grid-cols-3 gap-1 px-3 py-1.5">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                active
                  ? "bg-indigo-600 text-white shadow-sm shadow-indigo-500/25"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70"
              }`}
            >
              <span>{tab.label}</span>
              {tab.badge !== null && (
                <span
                  className={`tabular rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}