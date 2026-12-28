import { useEffect, useMemo, useState } from "react";
import { CATEGORIES } from "../data/sampleTrip";
import {
    formatMoney,
    getAvatarStyle,
    resolveExpenseShares,
    resolveItemizedShares,
} from "../services/splitEngine";
import SelectMenu from "./SelectMenu";

const PALETTE = ["#6366f1", "#10b981", "#06b6d4", "#f59e0b", "#ec4899", "#8b5cf6"];

function getInitial(name = "") {
    return name.trim().slice(0, 1).toUpperCase() || "?";
}

function makeItem(members) {
    return {
        id: `it-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: "",
        price: "",
        memberIds: members.map((m) => m.id),
    };
}

export default function ExpenseComposer({
    members,
    currency,
    compact = false,
    onAddExpense,
    onAddMember,
    onRemoveMember,
}) {
    const [title, setTitle] = useState("");
    const [amount, setAmount] = useState("");
    const [category, setCategory] = useState("food");
    const [customCategory, setCustomCategory] = useState("");
    const [paidBy, setPaidBy] = useState(members[0]?.id || "");
    const [splitMode, setSplitMode] = useState("equal");
    const [splitIds, setSplitIds] = useState(() => members.map((m) => m.id));
    const [customValues, setCustomValues] = useState({});
    const [quickCmd, setQuickCmd] = useState("");
    const [newPerson, setNewPerson] = useState("");
    const [newUpi, setNewUpi] = useState("");
    const [error, setError] = useState("");
    const [membersOpen, setMembersOpen] = useState(!compact);

    // Itemized receipt state
    const [receiptItems, setReceiptItems] = useState(() => [makeItem(members)]);
    const [taxPercent, setTaxPercent] = useState("5");
    const [tipAmount, setTipAmount] = useState("");

    useEffect(() => {
        setMembersOpen(!compact);
    }, [compact]);

    useEffect(() => {
        if (!members.some((m) => m.id === paidBy)) setPaidBy(members[0]?.id || "");
        setSplitIds((prev) => {
            const valid = prev.filter((id) => members.some((m) => m.id === id));
            return valid.length ? valid : members.map((m) => m.id);
        });
        setReceiptItems((prev) =>
            prev.map((it) => {
                const valid = it.memberIds.filter((id) => members.some((m) => m.id === id));
                return { ...it, memberIds: valid.length ? valid : members.map((m) => m.id) };
            })
        );
    }, [members, paidBy]);

    const payerOptions = useMemo(
        () =>
            members.map((m) => ({
                value: m.id,
                label: m.name,
                badge: getInitial(m.name),
                badgeClass: getAvatarStyle(m.name),
            })),
        [members]
    );

    const categoryOptions = useMemo(
        () =>
            CATEGORIES.map((c) => ({
                value: c.id,
                label:
                    c.id === "other" && customCategory.trim()
                        ? customCategory.trim()
                        : c.id === "other"
                            ? "Other (Custom label...)"
                            : c.label,
                dotColor: c.color,
            })),
        [customCategory]
    );

    function toggleSplitMember(id) {
        setSplitIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );
    }

    function excludePayer() {
        const others = members.filter((m) => m.id !== paidBy).map((m) => m.id);
        if (others.length > 0) {
            setSplitMode("equal");
            setSplitIds(others);
        }
    }

    function updateReceiptItem(id, patch) {
        setReceiptItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
    }

    function toggleItemMember(itemId, memberId) {
        setReceiptItems((prev) =>
            prev.map((it) => {
                if (it.id !== itemId) return it;
                const exists = it.memberIds.includes(memberId);
                const nextIds = exists
                    ? it.memberIds.filter((x) => x !== memberId)
                    : [...it.memberIds, memberId];
                return { ...it, memberIds: nextIds };
            })
        );
    }

    function removeReceiptItem(id) {
        setReceiptItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));
    }

    function applyQuickParse(e) {
        e.preventDefault();
        const raw = quickCmd.trim();
        if (!raw) return;
        const numMatch = raw.match(/(\d+(?:\.\d{1,2})?)/);
        if (numMatch) {
            setAmount(numMatch[1]);
            const beforeNum = raw.slice(0, numMatch.index).trim();
            const afterNum = raw.slice(numMatch.index + numMatch[1].length).trim().toLowerCase();
            if (beforeNum) setTitle(beforeNum.replace(/\b\w/g, (c) => c.toUpperCase()));
            const matchedCat = CATEGORIES.find((c) => afterNum.includes(c.id));
            if (matchedCat) setCategory(matchedCat.id);
        } else {
            setTitle(raw);
        }
        setSplitMode("equal");
        setQuickCmd("");
        setError("");
    }

    function handleExpenseSubmit(e) {
        e.preventDefault();
        setError("");
        if (!title.trim()) return setError("Please add a short expense title.");

        try {
            if (splitMode === "itemized") {
                const result = resolveItemizedShares({
                    items: receiptItems,
                    members,
                    taxPercent,
                    tipAmount,
                });
                onAddExpense({
                    title: title.trim(),
                    amount: result.total,
                    category,
                    customCategory: category === "other" ? customCategory.trim() : "",
                    paidBy,
                    splitMode: "itemized",
                    shares: result.sharesByMember,
                    splitBetween: result.splitBetween,
                });
                setTitle("");
                setAmount("");
                setCustomCategory("");
                setReceiptItems([makeItem(members)]);
                setTipAmount("");
                return;
            }

            const { sharesByMember, splitBetween } = resolveExpenseShares({
                amount,
                splitMode,
                members,
                selectedIds: splitIds,
                customValues,
            });
            onAddExpense({
                title: title.trim(),
                amount: Math.round(Number(amount) * 100) / 100,
                category,
                customCategory: category === "other" ? customCategory.trim() : "",
                paidBy,
                splitMode,
                shares: sharesByMember,
                splitBetween,
            });
            setTitle("");
            setAmount("");
            setCustomCategory("");
            setCustomValues({});
        } catch (err) {
            setError(err.message);
        }
    }

    function handleMemberAdd(e) {
        e.preventDefault();
        const clean = newPerson.trim();
        if (!clean) return;
        onAddMember(clean, newUpi.trim());
        setNewPerson("");
        setNewUpi("");
    }

    const itemizedPreview = useMemo(() => {
        if (splitMode !== "itemized") return null;
        try {
            return resolveItemizedShares({
                items: receiptItems,
                members,
                taxPercent,
                tipAmount,
            });
        } catch {
            return null;
        }
    }, [splitMode, receiptItems, members, taxPercent, tipAmount]);

    const previewSlices = useMemo(() => {
        if (splitMode === "itemized") {
            if (!itemizedPreview || itemizedPreview.total <= 0) return [];
            return members
                .map((m, idx) => {
                    const share = itemizedPreview.sharesByMember[m.id] || 0;
                    return {
                        id: m.id,
                        name: m.name,
                        share,
                        pct: (share / itemizedPreview.total) * 100,
                        color: PALETTE[idx % PALETTE.length],
                    };
                })
                .filter((s) => s.share > 0);
        }

        const total = Number(amount) || 0;
        if (total <= 0) return [];
        if (splitMode === "equal") {
            const active = members.filter((m) => splitIds.includes(m.id));
            if (!active.length) return [];
            const sliceVal = total / active.length;
            return active.map((m, idx) => ({
                id: m.id,
                name: m.name,
                share: sliceVal,
                pct: 100 / active.length,
                color: PALETTE[idx % PALETTE.length],
            }));
        }
        if (splitMode === "exact") {
            return members
                .map((m, idx) => ({
                    id: m.id,
                    name: m.name,
                    share: Number(customValues[m.id] || 0),
                    pct: (Number(customValues[m.id] || 0) / total) * 100,
                    color: PALETTE[idx % PALETTE.length],
                }))
                .filter((s) => s.share > 0);
        }
        return members
            .map((m, idx) => {
                const pct = Number(customValues[m.id] || 0);
                return {
                    id: m.id,
                    name: m.name,
                    share: (total * pct) / 100,
                    pct,
                    color: PALETTE[idx % PALETTE.length],
                };
            })
            .filter((s) => s.pct > 0);
    }, [amount, splitMode, members, splitIds, customValues, itemizedPreview]);

    return (
        <section
            className={`no-print rounded-2xl border border-slate-200/80 bg-white shadow-sm lg:sticky lg:top-20 dark:border-slate-800 dark:bg-[#0e131c] ${compact ? "p-3.5" : "p-5"
                }`}
        >
            <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-base font-bold tracking-tight">Add Expense</h2>
                {splitMode === "itemized" && itemizedPreview ? (
                    <span className="tabular rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                        Total {formatMoney(itemizedPreview.total, currency)}
                    </span>
                ) : (
                    previewSlices.length > 0 && (
                        <span className="tabular rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                            {formatMoney(previewSlices[0].share, currency)}
                            {splitMode === "equal" ? " / ea" : " top"}
                        </span>
                    )
                )}
            </div>

            <form onSubmit={applyQuickParse} className="mb-3 flex gap-2">
                <input
                    type="text"
                    placeholder='Quick fill: "Pizza 860 food"'
                    value={quickCmd}
                    onChange={(e) => setQuickCmd(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none transition focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
                />
                <button
                    type="submit"
                    className="shrink-0 rounded-xl border border-slate-200 bg-slate-100 px-3 text-xs font-bold text-indigo-600 transition hover:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-400"
                >
                    Fill
                </button>
            </form>

            {error && (
                <p className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
                    {error}
                </p>
            )}

            <form onSubmit={handleExpenseSubmit} className={compact ? "space-y-2.5" : "space-y-3"}>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <label className="space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        <span>Description</span>
                        <input
                            type="text"
                            placeholder={splitMode === "itemized" ? "Restaurant Bill..." : "Dinner, Cab, Rent..."}
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                    </label>
                    <label className="space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        <span>Total ({currency})</span>
                        <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            disabled={splitMode === "itemized"}
                            placeholder={splitMode === "itemized" ? "Auto-summed" : "0.00"}
                            value={splitMode === "itemized" ? itemizedPreview?.total || "" : amount}
                            onChange={(e) => setAmount(e.target.value)}
                            className="tabular w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                    </label>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="flex flex-col space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        <span>Paid By</span>
                        <SelectMenu
                            ariaLabel="Paid By"
                            value={paidBy}
                            options={payerOptions}
                            onChange={setPaidBy}
                            size="md"
                            menuClassName="w-full"
                        />
                    </div>
                    <div className="flex flex-col space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        <span>Category</span>
                        <SelectMenu
                            ariaLabel="Category"
                            value={category}
                            options={categoryOptions}
                            onChange={setCategory}
                            size="md"
                            menuClassName="w-full"
                        />
                    </div>
                </div>

                {category === "other" && (
                    <label className="block space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        <span>Custom Category Name (optional)</span>
                        <input
                            type="text"
                            placeholder="e.g. Auto, Laundry, Tickets..."
                            value={customCategory}
                            onChange={(e) => setCustomCategory(e.target.value)}
                            maxLength={24}
                            className="w-full rounded-xl border border-indigo-300 bg-indigo-50/40 px-3 py-1.5 text-xs text-slate-900 outline-none transition focus:border-indigo-500 dark:border-indigo-500/40 dark:bg-indigo-500/10 dark:text-slate-100"
                        />
                    </label>
                )}

                <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            Split Method
                        </span>
                        <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                            {[
                                { id: "equal", label: "Equal" },
                                { id: "exact", label: "Exact" },
                                { id: "percent", label: "% Share" },
                                { id: "itemized", label: "Receipt" },
                            ].map((m) => (
                                <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => setSplitMode(m.id)}
                                    className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${splitMode === m.id
                                            ? "bg-indigo-600 text-white shadow-sm"
                                            : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                                        }`}
                                >
                                    {m.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {splitMode === "equal" && (
                        <div className="space-y-2">
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setSplitIds(members.map((m) => m.id))}
                                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-indigo-500 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                >
                                    All ({members.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={excludePayer}
                                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-indigo-500 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                >
                                    Exclude payer
                                </button>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {members.map((m) => {
                                    const active = splitIds.includes(m.id);
                                    return (
                                        <button
                                            key={m.id}
                                            type="button"
                                            onClick={() => toggleSplitMember(m.id)}
                                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${active
                                                    ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-200"
                                                    : "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
                                                }`}
                                        >
                                            <span
                                                className={`grid h-4 w-4 place-items-center rounded-full border text-[9px] font-bold ${getAvatarStyle(
                                                    m.name
                                                )}`}
                                            >
                                                {getInitial(m.name)}
                                            </span>
                                            {m.name}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {(splitMode === "exact" || splitMode === "percent") && (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {members.map((m) => (
                                <div
                                    key={m.id}
                                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                                >
                                    <span className="truncate font-medium">{m.name}</span>
                                    <input
                                        type="number"
                                        step={splitMode === "percent" ? "1" : "0.01"}
                                        min="0"
                                        placeholder={splitMode === "percent" ? "%" : currency}
                                        value={customValues[m.id] ?? ""}
                                        onChange={(e) =>
                                            setCustomValues((prev) => ({ ...prev, [m.id]: e.target.value }))
                                        }
                                        className="tabular w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
                                    />
                                </div>
                            ))}
                        </div>
                    )}

                    {splitMode === "itemized" && (
                        <div className="space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-slate-700 dark:bg-slate-900/60">
                            {receiptItems.map((it) => (
                                <div
                                    key={it.id}
                                    className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700/80 dark:bg-slate-900"
                                >
                                    <div className="flex items-center gap-1.5">
                                        <input
                                            type="text"
                                            placeholder="Item (e.g. Pizza)"
                                            value={it.name}
                                            onChange={(e) => updateReceiptItem(it.id, { name: e.target.value })}
                                            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
                                        />
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            placeholder={currency}
                                            value={it.price}
                                            onChange={(e) => updateReceiptItem(it.id, { price: e.target.value })}
                                            className="tabular w-20 shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-right text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
                                        />
                                        {receiptItems.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() => removeReceiptItem(it.id)}
                                                className="px-1 text-sm text-slate-400 hover:text-rose-500"
                                                aria-label="Remove item"
                                            >
                                                ×
                                            </button>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap gap-1">
                                        {members.map((m) => {
                                            const on = it.memberIds.includes(m.id);
                                            return (
                                                <button
                                                    key={m.id}
                                                    type="button"
                                                    onClick={() => toggleItemMember(it.id, m.id)}
                                                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${on
                                                            ? "bg-indigo-600 text-white"
                                                            : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                                                        }`}
                                                >
                                                    {m.name}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}

                            <button
                                type="button"
                                onClick={() => setReceiptItems((prev) => [...prev, makeItem(members)])}
                                className="w-full rounded-lg border border-dashed border-slate-300 py-1.5 text-[11px] font-semibold text-indigo-600 transition hover:border-indigo-500 dark:border-slate-700 dark:text-indigo-400"
                            >
                                + Add Line Item
                            </button>

                            <div className="grid grid-cols-2 gap-2 pt-1">
                                <label className="space-y-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                    <span>GST / Tax (%)</span>
                                    <input
                                        type="number"
                                        step="0.1"
                                        min="0"
                                        placeholder="5"
                                        value={taxPercent}
                                        onChange={(e) => setTaxPercent(e.target.value)}
                                        className="tabular w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
                                    />
                                </label>
                                <label className="space-y-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                    <span>Tip / Charge ({currency})</span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        placeholder="0"
                                        value={tipAmount}
                                        onChange={(e) => setTipAmount(e.target.value)}
                                        className="tabular w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
                                    />
                                </label>
                            </div>
                        </div>
                    )}
                </div>

                {previewSlices.length > 0 && (
                    <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-900/70">
                        <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                            {previewSlices.map((sl) => (
                                <div
                                    key={sl.id}
                                    className="h-full transition-all duration-200"
                                    style={{
                                        width: `${Math.max(Math.min(sl.pct, 100), 6)}%`,
                                        background: sl.color,
                                    }}
                                />
                            ))}
                        </div>
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                            {previewSlices.map((sl) => (
                                <span key={sl.id} className="tabular inline-flex items-center gap-1">
                                    <i className="h-1.5 w-1.5 rounded-full" style={{ background: sl.color }} />
                                    {sl.name}:{" "}
                                    <b className="font-semibold text-slate-800 dark:text-slate-200">
                                        {formatMoney(sl.share, currency)}
                                    </b>
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                <button
                    type="submit"
                    className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:opacity-95 active:scale-[0.99]"
                >
                    Save Shared Expense
                </button>
            </form>

            <div
                className={`${compact ? "mt-3 pt-3" : "mt-4 pt-4"} border-t border-slate-200 dark:border-slate-800`}
            >
                <button
                    type="button"
                    onClick={() => setMembersOpen((prev) => !prev)}
                    className="flex w-full items-center justify-between text-left text-[11px] font-bold uppercase tracking-wider text-slate-500 transition hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                >
                    <span>Group Members & UPI ({members.length})</span>
                    <span>{membersOpen ? "Hide" : "Manage"}</span>
                </button>

                {membersOpen && (
                    <div className="mt-2.5">
                        <form onSubmit={handleMemberAdd} className="mb-2.5 space-y-2">
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    placeholder="Member name..."
                                    value={newPerson}
                                    onChange={(e) => setNewPerson(e.target.value)}
                                    maxLength={24}
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
                                />
                                <input
                                    type="text"
                                    placeholder="UPI (optional)"
                                    value={newUpi}
                                    onChange={(e) => setNewUpi(e.target.value)}
                                    maxLength={40}
                                    className="w-36 shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
                                />
                                <button
                                    type="submit"
                                    className="shrink-0 rounded-xl border border-slate-200 bg-slate-100 px-3 text-xs font-semibold transition hover:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
                                >
                                    + Add
                                </button>
                            </div>
                        </form>
                        <div className="flex flex-wrap gap-1.5">
                            {members.map((m) => (
                                <span
                                    key={m.id}
                                    title={m.upi ? `UPI: ${m.upi}` : "No UPI ID added"}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
                                >
                                    <span
                                        className={`grid h-4 w-4 place-items-center rounded-full border text-[9px] font-bold ${getAvatarStyle(
                                            m.name
                                        )}`}
                                    >
                                        {getInitial(m.name)}
                                    </span>
                                    {m.name}
                                    {m.upi && (
                                        <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.2 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                                            UPI
                                        </span>
                                    )}
                                    {members.length > 2 && (
                                        <button
                                            type="button"
                                            onClick={() => onRemoveMember(m.id)}
                                            className="text-slate-400 transition hover:text-rose-500"
                                            aria-label={`Remove ${m.name}`}
                                        >
                                            ×
                                        </button>
                                    )}
                                </span>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}