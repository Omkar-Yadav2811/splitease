import { useMemo, useState } from "react";
import SelectMenu from "./SelectMenu";

const CURRENCY_OPTIONS = [
  { value: "₹", label: "₹ INR" },
  { value: "$", label: "$ USD" },
  { value: "€", label: "€ EUR" },
  { value: "£", label: "£ GBP" },
];

export default function Navbar({
  spaces,
  activeSpaceId,
  groupName,
  currency,
  theme,
  density,
  onSelectSpace,
  onCreateSpace,
  onDeleteSpace,
  onRenameGroup,
  onChangeCurrency,
  onToggleTheme,
  onToggleDensity,
  onShareLink,
  onLoadSample,
  onExportCsv,
  onExportPdf,
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(groupName);
  const [creatingSpace, setCreatingSpace] = useState(false);
  const [newSpaceName, setNewSpaceName] = useState("");

  const spaceOptions = useMemo(
    () =>
      spaces.map((sp) => ({
        value: sp.id,
        label: sp.groupName,
      })),
    [spaces]
  );

  function commitRename(e) {
    e.preventDefault();
    const clean = draft.trim();
    if (clean) onRenameGroup(clean);
    setEditing(false);
  }

  function handleNewSpace(e) {
    e.preventDefault();
    const clean = newSpaceName.trim();
    if (!clean) return;
    onCreateSpace(clean);
    setNewSpaceName("");
    setCreatingSpace(false);
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-slate-800/80 dark:bg-[#0e131c]/85">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-2.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold text-white shadow-sm shadow-indigo-500/30">
            ⇄
          </div>
          <span className="text-base font-bold tracking-tight">SplitEase</span>

          <SelectMenu
            ariaLabel="Switch space"
            value={activeSpaceId}
            options={spaceOptions}
            onChange={onSelectSpace}
            size="sm"
            className="w-auto max-w-[175px] shrink-0 sm:max-w-[210px]"
            menuClassName="w-56"
          />

          {editing ? (
            <form onSubmit={commitRename}>
              <input
                autoFocus
                className="w-32 rounded-lg border border-indigo-500 bg-slate-100 px-2 py-1 text-xs font-semibold outline-none dark:bg-slate-800"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commitRename}
              />
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setDraft(groupName);
                setEditing(true);
              }}
              className="rounded-lg border border-transparent px-2 py-1 text-[11px] font-semibold text-slate-500 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-800 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              title="Rename active space"
            >
              Rename
            </button>
          )}

          {creatingSpace ? (
            <form onSubmit={handleNewSpace} className="flex items-center gap-1">
              <input
                autoFocus
                placeholder="Trip or flat name..."
                value={newSpaceName}
                onChange={(e) => setNewSpaceName(e.target.value)}
                className="w-32 rounded-lg border border-indigo-500 bg-slate-100 px-2 py-1 text-xs outline-none dark:bg-slate-800"
              />
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-2 py-1 text-[11px] font-semibold text-white"
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => setCreatingSpace(false)}
                className="rounded-lg px-1.5 py-1 text-xs text-slate-400"
              >
                ×
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setCreatingSpace(true)}
              className="rounded-lg border border-dashed border-slate-300 px-2 py-1 text-[11px] font-semibold text-indigo-600 transition hover:border-indigo-500 dark:border-slate-700 dark:text-indigo-400"
            >
              + Space
            </button>
          )}

          {spaces.length > 1 && (
            <button
              type="button"
              onClick={() => onDeleteSpace(activeSpaceId)}
              title="Delete active space"
              className="rounded-lg px-1.5 py-1 text-[11px] font-medium text-slate-400 transition hover:text-rose-500"
            >
              Delete Space
            </button>
          )}
        </div>

        <div className="no-print flex flex-wrap items-center gap-1.5 sm:gap-2">
          <SelectMenu
            ariaLabel="Currency"
            value={currency}
            options={CURRENCY_OPTIONS}
            onChange={onChangeCurrency}
            size="sm"
            className="w-auto shrink-0"
            menuClassName="w-36"
            align="left"
          />

          <button
            type="button"
            onClick={onShareLink}
            className="shrink-0 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:border-indigo-400 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
          >
            Share Link
          </button>

          <button
            type="button"
            onClick={onLoadSample}
            className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold transition hover:border-indigo-500 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:hover:text-indigo-400"
          >
            Demo Trip
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold transition hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:hover:text-emerald-400"
          >
            CSV / Sheets
          </button>

          <button
            type="button"
            onClick={onExportPdf}
            className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold transition hover:border-rose-500 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:hover:text-rose-400"
          >
            PDF
          </button>

          <button
            type="button"
            onClick={onToggleDensity}
            title="Toggle layout density"
            className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold transition hover:border-indigo-500 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:hover:text-indigo-400"
          >
            {density === "compact" ? "Compact" : "Balanced"}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle light and dark theme"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-sm transition hover:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
          >
            {theme === "dark" ? "☀" : "☾"}
          </button>
        </div>
      </div>
    </header>
  );
}