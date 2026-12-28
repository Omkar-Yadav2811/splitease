import { useEffect, useMemo, useRef, useState } from "react";
import Navbar from "./components/Navbar";
import StatsStrip from "./components/StatsStrip";
import ExpenseComposer from "./components/ExpenseComposer";
import SettlementPanel from "./components/SettlementPanel";
import MemberInspector from "./components/MemberInspector";
import ActivityFeed from "./components/ActivityFeed";
import MobileTabBar from "./components/MobileTabBar";
import { createBlankSpace, createSampleSpace } from "./data/sampleTrip";
import { downloadExpensesCsv, exportSummaryPdf } from "./services/exporters";
import {
  calculateBalances,
  decodeSpaceSnapshot,
  encodeSpaceSnapshot,
  formatMoney,
  loadStore,
  loadTheme,
  persistTheme,
  saveStore,
} from "./services/splitEngine";

const DENSITY_KEY = "splitease_density_v1";

function loadDensity() {
  try {
    const saved = localStorage.getItem(DENSITY_KEY);
    return saved === "compact" ? "compact" : "balanced";
  } catch {
    return "balanced";
  }
}

export default function App() {
  const [theme, setTheme] = useState(loadTheme);
  const [density, setDensity] = useState(loadDensity);
  const [mobileTab, setMobileTab] = useState("add");
  const [store, setStore] = useState(() => {
    const base = loadStore();
    const shared = decodeSpaceSnapshot(window.location.hash);
    if (!shared) return base;
    return {
      activeSpaceId: shared.id,
      spaces: [shared, ...base.spaces],
    };
  });

  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    persistTheme(theme);
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(DENSITY_KEY, density);
    } catch {
      // ignore storage errors
    }
  }, [density]);

  useEffect(() => {
    saveStore(store);
  }, [store]);

  const activeSpace = useMemo(
    () => store.spaces.find((s) => s.id === store.activeSpaceId) || store.spaces[0],
    [store]
  );

  function notify(message, undoAction = null) {
    setToast({ message, undoAction });
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setToast(null), undoAction ? 5000 : 2600);
  }

  function updateActiveSpace(updater) {
    setStore((prev) => ({
      ...prev,
      spaces: prev.spaces.map((sp) => {
        if (sp.id !== prev.activeSpaceId) return sp;
        return typeof updater === "function" ? updater(sp) : updater;
      }),
    }));
  }

  const {
    totalSpend,
    unsettledTotal,
    settledRatio,
    memberStats,
    settlements,
    categoryBreakdown,
  } = useMemo(
    () => calculateBalances(activeSpace.members, activeSpace.expenses),
    [activeSpace.members, activeSpace.expenses]
  );

  const inspectedMember = useMemo(
    () => memberStats.find((m) => m.id === selectedMemberId) || null,
    [memberStats, selectedMemberId]
  );

  const isCompact = density === "compact";

  function handleAddExpense(data) {
    const entry = {
      id: `exp-${Date.now()}`,
      ...data,
      createdAt: new Date().toISOString(),
      isSettlement: false,
    };
    updateActiveSpace((prev) => ({
      ...prev,
      expenses: [entry, ...prev.expenses],
    }));
    notify(`Added "${entry.title}" (${formatMoney(entry.amount, activeSpace.currency)})`);
  }

  function handleSettleTransfer(transfer) {
    const settlementEntry = {
      id: `settle-${Date.now()}`,
      title: `${transfer.fromName} paid ${transfer.toName}`,
      amount: transfer.amount,
      category: "other",
      paidBy: transfer.fromId,
      splitMode: "exact",
      shares: { [transfer.toId]: transfer.amount },
      splitBetween: [transfer.toId],
      createdAt: new Date().toISOString(),
      isSettlement: true,
    };
    const spaceId = activeSpace.id;

    updateActiveSpace((prev) => ({
      ...prev,
      expenses: [settlementEntry, ...prev.expenses],
    }));

    notify(`Settled ${formatMoney(transfer.amount, activeSpace.currency)}`, () => {
      setStore((prev) => ({
        ...prev,
        spaces: prev.spaces.map((s) =>
          s.id === spaceId
            ? { ...s, expenses: s.expenses.filter((e) => e.id !== settlementEntry.id) }
            : s
        ),
      }));
    });
  }

  function handleCopyReminder(transfer) {
    if (transfer?.customMsg) {
      navigator.clipboard?.writeText(transfer.customMsg).catch(() => { });
      notify(transfer.toastMsg || "Copied to clipboard");
      return;
    }
    const line = `${activeSpace.groupName}: ${transfer.fromName} owes ${transfer.toName} ${formatMoney(transfer.amount, activeSpace.currency)}`;
    navigator.clipboard?.writeText(line).catch(() => { });
    notify("Settlement reminder copied");
  }

  function handleDeleteExpense(id) {
    const target = activeSpace.expenses.find((e) => e.id === id);
    if (!target) return;
    const spaceId = activeSpace.id;

    updateActiveSpace((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));

    notify(`Removed "${target.title}"`, () => {
      setStore((prev) => ({
        ...prev,
        spaces: prev.spaces.map((s) =>
          s.id === spaceId ? { ...s, expenses: [target, ...s.expenses] } : s
        ),
      }));
    });
  }

  function handleAddMember(name, upi = "") {
    if (activeSpace.members.some((m) => m.name.toLowerCase() === name.toLowerCase())) {
      notify(`${name} is already in this space`);
      return;
    }
    const newMember = { id: `m-${Date.now()}`, name, upi };
    updateActiveSpace((prev) => ({
      ...prev,
      members: [...prev.members, newMember],
    }));
    notify(`Added ${name}`);
  }

  function handleRemoveMember(id) {
    if (activeSpace.members.length <= 2) return;
    if (selectedMemberId === id) setSelectedMemberId(null);
    updateActiveSpace((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== id),
    }));
    notify("Member removed");
  }

  function handleCreateSpace(name) {
    const created = createBlankSpace(`space-${Date.now()}`, name);
    setSelectedMemberId(null);
    setStore((prev) => ({
      activeSpaceId: created.id,
      spaces: [...prev.spaces, created],
    }));
    notify(`Created "${name}"`);
  }

  function handleDeleteSpace(id) {
    if (store.spaces.length <= 1) return;
    setSelectedMemberId(null);
    setStore((prev) => {
      const remaining = prev.spaces.filter((s) => s.id !== id);
      return {
        activeSpaceId: remaining[0].id,
        spaces: remaining,
      };
    });
    notify("Space deleted");
  }

  function handleShareLink() {
    const encoded = encodeSpaceSnapshot(activeSpace);
    const url = `${window.location.origin}${window.location.pathname}#share=${encoded}`;
    window.history.replaceState(null, "", `#share=${encoded}`);
    navigator.clipboard?.writeText(url).catch(() => { });
    notify("Shareable snapshot link copied to clipboard");
  }

  function handleLoadSample() {
    const sample = createSampleSpace(`sample-${Date.now()}`);
    setSelectedMemberId(null);
    setStore((prev) => ({
      activeSpaceId: sample.id,
      spaces: [sample, ...prev.spaces],
    }));
    notify("Added Goa Weekend sample trip");
  }

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-[#070a0f] dark:text-slate-100">
      <Navbar
        spaces={store.spaces}
        activeSpaceId={activeSpace.id}
        groupName={activeSpace.groupName}
        currency={activeSpace.currency}
        theme={theme}
        density={density}
        onSelectSpace={(id) => {
          setSelectedMemberId(null);
          setStore((prev) => ({ ...prev, activeSpaceId: id }));
        }}
        onCreateSpace={handleCreateSpace}
        onDeleteSpace={handleDeleteSpace}
        onRenameGroup={(groupName) => {
          updateActiveSpace((prev) => ({ ...prev, groupName }));
          notify(`Renamed to "${groupName}"`);
        }}
        onChangeCurrency={(currency) =>
          updateActiveSpace((prev) => ({ ...prev, currency }))
        }
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        onToggleDensity={() => setDensity((d) => (d === "compact" ? "balanced" : "compact"))}
        onShareLink={handleShareLink}
        onLoadSample={handleLoadSample}
        onExportCsv={() => {
          downloadExpensesCsv(activeSpace.expenses, activeSpace.members, activeSpace.groupName);
          notify("Exported CSV for Excel & Google Sheets");
        }}
        onExportPdf={exportSummaryPdf}
      />

      <main
        className={`mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:pb-8 ${isCompact ? "space-y-3 py-3.5" : "space-y-4 py-5"
          }`}
      >
        <StatsStrip
          totalSpend={totalSpend}
          unsettledTotal={unsettledTotal}
          memberCount={activeSpace.members.length}
          expenseCount={activeSpace.expenses.filter((e) => !e.isSettlement).length}
          currency={activeSpace.currency}
          categoryBreakdown={categoryBreakdown}
        />

        <div
          className={`grid grid-cols-1 items-start lg:grid-cols-[400px_minmax(0,1fr)] ${isCompact ? "gap-3" : "gap-4"
            }`}
        >
          <div className={mobileTab === "add" ? "block" : "hidden lg:block"}>
            <ExpenseComposer
              members={activeSpace.members}
              currency={activeSpace.currency}
              compact={isCompact}
              onAddExpense={handleAddExpense}
              onAddMember={handleAddMember}
              onRemoveMember={handleRemoveMember}
            />
          </div>

          <div
            className={`${mobileTab === "settle" || mobileTab === "ledger" ? "block" : "hidden lg:block"
              } ${isCompact ? "space-y-3" : "space-y-4"}`}
          >
            <div className={mobileTab === "settle" ? "block" : "hidden lg:block"}>
              <SettlementPanel
                memberStats={memberStats}
                settlements={settlements}
                settledRatio={settledRatio}
                currency={activeSpace.currency}
                selectedMemberId={selectedMemberId}
                onSelectMember={setSelectedMemberId}
                onSettleTransfer={handleSettleTransfer}
                onCopyReminder={handleCopyReminder}
              />

              {inspectedMember && (
                <div className="mt-4">
                  <MemberInspector
                    member={inspectedMember}
                    currency={activeSpace.currency}
                    onClose={() => setSelectedMemberId(null)}
                  />
                </div>
              )}
            </div>

            <div className={mobileTab === "ledger" ? "block" : "hidden lg:block"}>
              <ActivityFeed
                expenses={activeSpace.expenses}
                members={activeSpace.members}
                currency={activeSpace.currency}
                compact={isCompact}
                onDeleteExpense={handleDeleteExpense}
              />
            </div>
          </div>
        </div>
      </main>

      <MobileTabBar
        activeTab={mobileTab}
        onChangeTab={setMobileTab}
        settlementCount={settlements.length}
        expenseCount={activeSpace.expenses.filter((e) => !e.isSettlement).length}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-20 left-4 right-4 z-50 flex items-center justify-between gap-3 rounded-xl border border-indigo-500/50 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg sm:left-auto sm:right-6 lg:bottom-5"
        >
          <span>{toast.message}</span>
          {toast.undoAction && (
            <button
              type="button"
              onClick={() => {
                toast.undoAction();
                setToast(null);
              }}
              className="rounded-md bg-indigo-500 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-indigo-400"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}