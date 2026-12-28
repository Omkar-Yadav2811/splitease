import { useState } from "react";
import { formatMoney, getAvatarStyle } from "../services/splitEngine";
import UpiModal from "./UpiModal";

function getInitial(name = "") {
    return name.trim().slice(0, 1).toUpperCase() || "?";
}

export default function SettlementPanel({
    groupName = "SplitEase Group",
    memberStats,
    settlements,
    settledRatio,
    currency,
    selectedMemberId,
    onSelectMember,
    onSettleTransfer,
    onCopyReminder,
}) {
    const [viewMode, setViewMode] = useState("list");
    const [upiTransfer, setUpiTransfer] = useState(null);

    function handleCopyWhatsAppNote() {
        if (settlements.length === 0) return;
        const lines = [
            `*${groupName} — Settlement Summary*`,
            ...settlements.map(
                (t, idx) =>
                    `${idx + 1}. *${t.fromName}* → *${t.toName}*: *${formatMoney(t.amount, currency)}*${t.toUpi ? ` (${t.toUpi})` : ""
                    }`
            ),
            `_Sent via SplitEase_`,
        ];
        onCopyReminder({
            customMsg: lines.join("\n"),
            toastMsg: "WhatsApp settlement note copied",
        });
    }

    return (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0e131c]">
            {/* Header & Progress */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h2 className="text-base font-bold tracking-tight">Smart Settle-Up Plan</h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {settlements.length === 0
                            ? "Everyone is completely settled."
                            : `Simplified into ${settlements.length} minimum transfer${settlements.length === 1 ? "" : "s"
                            }.`}
                    </p>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2">
                    <span className="tabular rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        {settledRatio}% Settled
                    </span>

                    {settlements.length > 0 && (
                        <>
                            <button
                                type="button"
                                onClick={handleCopyWhatsAppNote}
                                className="rounded-lg border border-emerald-500/35 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                            >
                                Copy WhatsApp Note
                            </button>

                            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                                {[
                                    { id: "list", label: "List" },
                                    { id: "flow", label: "Flow" },
                                ].map((tab) => (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setViewMode(tab.id)}
                                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${viewMode === tab.id
                                                ? "bg-indigo-600 text-white shadow-sm"
                                                : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                                            }`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Member Net Balances with Deterministic Pastel Avatars */}
            <div className="mb-4 flex flex-wrap gap-2">
                {memberStats.map((m) => {
                    const isSelected = selectedMemberId === m.id;
                    const isPositive = m.net > 0.01;
                    const isNegative = m.net < -0.01;

                    return (
                        <button
                            key={m.id}
                            type="button"
                            onClick={() => onSelectMember(isSelected ? null : m.id)}
                            className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-left text-xs transition ${isSelected
                                    ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-500/15"
                                    : "border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-slate-700"
                                }`}
                        >
                            <span
                                className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] font-bold ${getAvatarStyle(
                                    m.name
                                )}`}
                            >
                                {getInitial(m.name)}
                            </span>
                            <span className="font-semibold text-slate-800 dark:text-slate-100">{m.name}</span>
                            <span
                                className={`tabular font-bold ${isPositive
                                        ? "text-emerald-600 dark:text-emerald-400"
                                        : isNegative
                                            ? "text-rose-600 dark:text-rose-400"
                                            : "text-slate-400"
                                    }`}
                            >
                                {isPositive ? "+" : ""}
                                {formatMoney(m.net, currency)}
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* Empty / All Settled State */}
            {settlements.length === 0 ? (
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-50/60 px-4 py-5 text-center dark:bg-emerald-500/10">
                    <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                        All Settled Up
                    </p>
                    <p className="mt-0.5 text-xs text-emerald-600/80 dark:text-emerald-400/80">
                        No pending transfers remain in this space.
                    </p>
                </div>
            ) : viewMode === "flow" ? (
                /* Visual Debt-Simplification Flow View */
                <div className="space-y-2.5">
                    {settlements.map((t, idx) => (
                        <div
                            key={`${t.fromId}-${t.toId}-${idx}`}
                            className="flex flex-col gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900/60"
                        >
                            <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
                                {/* Debtor Node */}
                                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 sm:px-2.5 sm:text-xs dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                                    <span
                                        className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border text-[9px] font-bold ${getAvatarStyle(
                                            t.fromName
                                        )}`}
                                    >
                                        {getInitial(t.fromName)}
                                    </span>
                                    <span className="max-w-[72px] truncate sm:max-w-none">{t.fromName}</span>
                                </span>

                                {/* Directional Flow Line & Amount */}
                                <div className="flex min-w-[64px] flex-1 items-center gap-1">
                                    <div className="h-[2px] min-w-[8px] flex-1 bg-gradient-to-r from-rose-400/70 via-indigo-500 to-emerald-400/70" />
                                    <span className="tabular shrink-0 rounded-full border border-indigo-200 bg-white px-2 py-0.5 text-[11px] font-bold text-indigo-700 shadow-xs dark:border-indigo-500/40 dark:bg-[#0e131c] dark:text-indigo-300">
                                        {formatMoney(t.amount, currency)}
                                    </span>
                                    <div className="h-[2px] min-w-[8px] flex-1 bg-gradient-to-r from-indigo-500 to-emerald-400/80" />
                                    <span className="shrink-0 text-xs font-bold text-emerald-500">→</span>
                                </div>

                                {/* Creditor Node */}
                                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 sm:px-2.5 sm:text-xs dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                                    <span
                                        className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border text-[9px] font-bold ${getAvatarStyle(
                                            t.toName
                                        )}`}
                                    >
                                        {getInitial(t.toName)}
                                    </span>
                                    <span className="max-w-[72px] truncate sm:max-w-none">{t.toName}</span>
                                </span>
                            </div>

                            <div className="no-print flex shrink-0 items-center justify-end gap-1.5 border-t border-slate-200/70 pt-2 sm:border-t-0 sm:pt-0 dark:border-slate-800">
                                {t.toUpi && (
                                    <button
                                        type="button"
                                        onClick={() => setUpiTransfer(t)}
                                        className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-indigo-500"
                                    >
                                        Pay UPI
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => onSettleTransfer(t)}
                                    className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
                                >
                                    Settled
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                /* Standard List View */
                <div className="space-y-2">
                    {settlements.map((t, idx) => (
                        <div
                            key={`${t.fromId}-${t.toId}-${idx}`}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/60"
                        >
                            <div className="flex min-w-0 items-center gap-1.5 text-xs sm:text-sm">
                                <span
                                    className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] font-bold ${getAvatarStyle(
                                        t.fromName
                                    )}`}
                                >
                                    {getInitial(t.fromName)}
                                </span>
                                <b className="font-semibold text-slate-900 dark:text-white">{t.fromName}</b>
                                <span className="text-slate-500 dark:text-slate-400">pays</span>
                                <span
                                    className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] font-bold ${getAvatarStyle(
                                        t.toName
                                    )}`}
                                >
                                    {getInitial(t.toName)}
                                </span>
                                <b className="font-semibold text-slate-900 dark:text-white">{t.toName}</b>
                                <span className="tabular ml-1 font-bold text-indigo-600 dark:text-indigo-400">
                                    {formatMoney(t.amount, currency)}
                                </span>
                            </div>

                            <div className="no-print flex flex-wrap items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => onCopyReminder(t)}
                                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-indigo-500 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                >
                                    Copy
                                </button>
                                {t.toUpi && (
                                    <button
                                        type="button"
                                        onClick={() => setUpiTransfer(t)}
                                        className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-indigo-500"
                                    >
                                        Pay UPI
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => onSettleTransfer(t)}
                                    className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
                                >
                                    Mark Settled
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <UpiModal
                transfer={upiTransfer}
                currency={currency}
                onClose={() => setUpiTransfer(null)}
                onCopy={(msg) => onCopyReminder({ customMsg: msg })}
            />
        </section>
    );
}