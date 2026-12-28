import { CATEGORIES, createSampleSpace } from "../data/sampleTrip";

const STORAGE_KEY = "splitease_spaces_v1";
const THEME_KEY = "splitease_theme_v1";

export function loadTheme() {
    try {
        const saved = localStorage.getItem(THEME_KEY);
        if (saved === "light" || saved === "dark") return saved;
        return window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
    } catch {
        return "dark";
    }
}

export function persistTheme(theme) {
    try {
        localStorage.setItem(THEME_KEY, theme);
    } catch {
        // ignore storage quota errors
    }
}

function normalizeSpace(space, fallbackId = "space-default") {
    const members =
        Array.isArray(space?.members) && space.members.length >= 2
            ? space.members.map((m, i) => ({
                id: m.id || `m-${i + 1}`,
                name: String(m.name || `Member ${i + 1}`).trim(),
                upi: String(m.upi || "").trim(),
            }))
            : createSampleSpace(fallbackId).members;

    const expenses = Array.isArray(space?.expenses) ? space.expenses : [];

    return {
        id: space?.id || fallbackId,
        groupName: String(space?.groupName || "Shared Space").trim() || "Shared Space",
        currency: space?.currency || "₹",
        members,
        expenses,
    };
}

export function loadStore() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            const sample = createSampleSpace("space-goa-2026");
            return { activeSpaceId: sample.id, spaces: [sample] };
        }
        const parsed = JSON.parse(raw);

        // Migrate legacy single-space state if present
        if (Array.isArray(parsed.members) && Array.isArray(parsed.expenses)) {
            const migrated = normalizeSpace({ ...parsed, id: "space-migrated" }, "space-migrated");
            return { activeSpaceId: migrated.id, spaces: [migrated] };
        }

        const spaces = Array.isArray(parsed.spaces) && parsed.spaces.length > 0
            ? parsed.spaces.map((sp, idx) => normalizeSpace(sp, `space-${idx + 1}`))
            : [createSampleSpace("space-goa-2026")];

        const activeSpaceId = spaces.some((s) => s.id === parsed.activeSpaceId)
            ? parsed.activeSpaceId
            : spaces[0].id;

        return { activeSpaceId, spaces };
    } catch {
        const sample = createSampleSpace("space-goa-2026");
        return { activeSpaceId: sample.id, spaces: [sample] };
    }
}

export function saveStore(store) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
        // ignore storage quota errors
    }
}

export function encodeSpaceSnapshot(space) {
    const compact = {
        n: space.groupName,
        c: space.currency,
        m: space.members.map((m) => [m.id, m.name, m.upi || ""]),
        e: space.expenses.map((e) => [
            e.id,
            e.title,
            e.amount,
            e.category,
            e.paidBy,
            e.splitMode || "equal",
            e.shares || {},
            e.splitBetween || [],
            e.createdAt,
            e.isSettlement ? 1 : 0,
            e.customCategory || "",
        ]),
    };
    const json = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeSpaceSnapshot(hashString) {
    if (!hashString || !hashString.includes("share=")) return null;
    try {
        const match = hashString.match(/share=([A-Za-z0-9\-_]+)/);
        if (!match) return null;
        let b64 = match[1].replace(/-/g, "+").replace(/_/g, "/");
        while (b64.length % 4) b64 += "=";
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const json = new TextDecoder().decode(bytes);
        const compact = JSON.parse(json);

        return normalizeSpace(
            {
                id: `shared-${Date.now().toString(36)}`,
                groupName: `${compact.n || "Shared Trip"} (Shared)`,
                currency: compact.c || "₹",
                members: (compact.m || []).map(([id, name, upi]) => ({ id, name, upi })),
                expenses: (compact.e || []).map(
                    ([
                        id,
                        title,
                        amount,
                        category,
                        paidBy,
                        splitMode,
                        shares,
                        splitBetween,
                        createdAt,
                        isSettlement,
                        customCategory,
                    ]) => ({
                        id,
                        title,
                        amount,
                        category,
                        paidBy,
                        splitMode,
                        shares,
                        splitBetween,
                        createdAt,
                        isSettlement: Boolean(isSettlement),
                        customCategory: customCategory || "",
                    })
                ),
            },
            "shared-space"
        );
    } catch {
        return null;
    }
}

export function formatMoney(amount, currency = "₹") {
    const num = Number(amount) || 0;
    const abs = Math.abs(num).toLocaleString("en-IN", {
        minimumFractionDigits: num % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
    });
    return `${num < 0 ? "-" : ""}${currency}${abs}`;
}

export function buildUpiLink({ upiId, payeeName, amount, note }) {
    if (!upiId) return null;
    const params = new URLSearchParams({
        pa: upiId.trim(),
        pn: payeeName.trim(),
        am: Number(amount).toFixed(2),
        cu: "INR",
        tn: note || "SplitEase Settlement",
    });
    return `upi://pay?${params.toString()}`;
}

export function resolveExpenseShares({ amount, splitMode, members, selectedIds, customValues }) {
    const total = Number(amount);
    if (!Number.isFinite(total) || total <= 0) {
        throw new Error("Please enter a valid positive amount.");
    }

    const sharesByMember = {};
    members.forEach((m) => {
        sharesByMember[m.id] = 0;
    });

    if (splitMode === "equal") {
        const active = members.filter((m) => selectedIds.includes(m.id));
        if (active.length === 0) {
            throw new Error("Select at least one person to split with.");
        }
        const rawEach = total / active.length;
        let allocated = 0;
        active.forEach((m, idx) => {
            const val =
                idx === active.length - 1
                    ? Math.round((total - allocated) * 100) / 100
                    : Math.round(rawEach * 100) / 100;
            allocated += val;
            sharesByMember[m.id] = val;
        });
        return { sharesByMember, splitBetween: active.map((m) => m.id) };
    }

    if (splitMode === "exact") {
        let sum = 0;
        const splitBetween = [];
        for (const m of members) {
            const val = Math.round((Number(customValues[m.id]) || 0) * 100) / 100;
            if (val < 0) throw new Error("Exact shares cannot be negative.");
            sharesByMember[m.id] = val;
            sum += val;
            if (val > 0) splitBetween.push(m.id);
        }
        if (Math.abs(sum - total) > 0.05) {
            throw new Error(
                `Exact shares sum to ${sum.toFixed(2)}, expected ${total.toFixed(2)}.`
            );
        }
        return { sharesByMember, splitBetween };
    }

    if (splitMode === "percent") {
        let pctSum = 0;
        const splitBetween = [];
        for (const m of members) {
            const pct = Number(customValues[m.id]) || 0;
            if (pct < 0) throw new Error("Percentages cannot be negative.");
            pctSum += pct;
            if (pct > 0) splitBetween.push(m.id);
        }
        if (Math.abs(pctSum - 100) > 0.05) {
            throw new Error(`Percentages must add up to 100% (currently ${pctSum}%).`);
        }
        let allocated = 0;
        splitBetween.forEach((id, idx) => {
            const pct = Number(customValues[id]) || 0;
            const val =
                idx === splitBetween.length - 1
                    ? Math.round((total - allocated) * 100) / 100
                    : Math.round(((total * pct) / 100) * 100) / 100;
            allocated += val;
            sharesByMember[id] = val;
        });
        return { sharesByMember, splitBetween };
    }

    throw new Error("Unsupported split mode.");
}

export function resolveItemizedShares({ items, members, taxPercent = 0, tipAmount = 0 }) {
    const validItems = items.filter(
        (it) => it.name.trim() && Number(it.price) > 0 && (it.memberIds || []).length > 0
    );

    if (validItems.length === 0) {
        throw new Error("Add at least one item with a price and at least one member.");
    }

    const subtotals = new Map();
    members.forEach((m) => subtotals.set(m.id, 0));

    let itemsSubtotal = 0;

    for (const item of validItems) {
        const price = Number(item.price);
        itemsSubtotal += price;
        const activeIds = item.memberIds.filter((id) => subtotals.has(id));
        if (activeIds.length === 0) continue;

        const each = price / activeIds.length;
        activeIds.forEach((id) => {
            subtotals.set(id, subtotals.get(id) + each);
        });
    }

    const taxAmt = (itemsSubtotal * Math.max(0, Number(taxPercent) || 0)) / 100;
    const tipAmt = Math.max(0, Number(tipAmount) || 0);
    const grandTotal = Math.round((itemsSubtotal + taxAmt + tipAmt) * 100) / 100;

    const activeMembers = Array.from(subtotals.entries()).filter(([, sub]) => sub > 0);
    const sharesByMember = {};
    const splitBetween = [];

    let allocated = 0;
    activeMembers.forEach(([id, sub], idx) => {
        const weight = itemsSubtotal > 0 ? sub / itemsSubtotal : 0;
        const rawShare = sub + (taxAmt + tipAmt) * weight;
        const share =
            idx === activeMembers.length - 1
                ? Math.round((grandTotal - allocated) * 100) / 100
                : Math.round(rawShare * 100) / 100;

        allocated += share;
        sharesByMember[id] = share;
        splitBetween.push(id);
    });

    return {
        total: grandTotal,
        subtotal: Math.round(itemsSubtotal * 100) / 100,
        taxAmt: Math.round(taxAmt * 100) / 100,
        tipAmt: Math.round(tipAmt * 100) / 100,
        sharesByMember,
        splitBetween,
    };
}

export function calculateBalances(members, expenses) {
    const paidMap = new Map();
    const owedMap = new Map();

    members.forEach((m) => {
        paidMap.set(m.id, 0);
        owedMap.set(m.id, 0);
    });

    let totalSpend = 0;
    const breakdownMap = new Map();
    CATEGORIES.forEach((c) => {
        breakdownMap.set(c.id, { id: c.id, label: c.label, color: c.color, value: 0 });
    });

    const CUSTOM_COLORS = ["#14b8a6", "#f97316", "#a855f7", "#0ea5e9", "#84cc16", "#e11d48"];
    let customColorIdx = 0;

    for (const exp of expenses) {
        const amount = Number(exp.amount) || 0;
        if (amount <= 0) continue;

        if (!exp.isSettlement) {
            totalSpend += amount;
            const customLabel = (exp.customCategory || "").trim();
            const key =
                exp.category === "other" && customLabel
                    ? `custom:${customLabel.toLowerCase()}`
                    : CATEGORIES.some((c) => c.id === exp.category)
                        ? exp.category
                        : "other";

            if (!breakdownMap.has(key)) {
                const color = CUSTOM_COLORS[customColorIdx % CUSTOM_COLORS.length];
                customColorIdx++;
                breakdownMap.set(key, {
                    id: key,
                    label: customLabel,
                    color,
                    value: 0,
                });
            }
            breakdownMap.get(key).value += amount;
        }

        if (paidMap.has(exp.paidBy)) {
            paidMap.set(exp.paidBy, paidMap.get(exp.paidBy) + amount);
        }

        const shares = exp.shares || {};
        const hasExplicitShares = Object.keys(shares).length > 0;
        if (hasExplicitShares) {
            for (const [memberId, shareVal] of Object.entries(shares)) {
                if (owedMap.has(memberId)) {
                    owedMap.set(memberId, owedMap.get(memberId) + (Number(shareVal) || 0));
                }
            }
        } else {
            const targets =
                Array.isArray(exp.splitBetween) && exp.splitBetween.length > 0
                    ? exp.splitBetween.filter((id) => owedMap.has(id))
                    : members.map((m) => m.id);
            if (targets.length > 0) {
                const each = amount / targets.length;
                targets.forEach((id) => owedMap.set(id, owedMap.get(id) + each));
            }
        }
    }

    const memberStats = members.map((m) => {
        const paid = Math.round((paidMap.get(m.id) || 0) * 100) / 100;
        const owed = Math.round((owedMap.get(m.id) || 0) * 100) / 100;
        const net = Math.round((paid - owed) * 100) / 100;
        return { ...m, paid, owed, net };
    });

    const debtors = memberStats
        .filter((m) => m.net < -0.01)
        .map((m) => ({ ...m, remaining: Math.abs(m.net) }))
        .sort((a, b) => b.remaining - a.remaining);

    const creditors = memberStats
        .filter((m) => m.net > 0.01)
        .map((m) => ({ ...m, remaining: m.net }))
        .sort((a, b) => b.remaining - a.remaining);

    const settlements = [];
    let i = 0;
    let j = 0;

    while (i < debtors.length && j < creditors.length) {
        const debtor = debtors[i];
        const creditor = creditors[j];
        const settleAmt = Math.min(debtor.remaining, creditor.remaining);
        const rounded = Math.round(settleAmt * 100) / 100;

        if (rounded >= 0.01) {
            settlements.push({
                fromId: debtor.id,
                fromName: debtor.name,
                toId: creditor.id,
                toName: creditor.name,
                toUpi: creditor.upi || "",
                amount: rounded,
            });
        }

        debtor.remaining = Math.round((debtor.remaining - settleAmt) * 100) / 100;
        creditor.remaining = Math.round((creditor.remaining - settleAmt) * 100) / 100;

        if (debtor.remaining <= 0.01) i++;
        if (creditor.remaining <= 0.01) j++;
    }

    const unsettledTotal =
        Math.round(settlements.reduce((acc, t) => acc + t.amount, 0) * 100) / 100;

    const grossDebt =
        Math.round(
            memberStats.reduce((acc, m) => acc + (m.net < 0 ? Math.abs(m.net) : 0), 0) * 100
        ) / 100;

    const settledRatio =
        grossDebt > 0
            ? Math.max(0, Math.min(100, Math.round(((grossDebt - unsettledTotal) / grossDebt) * 100)))
            : 100;

    const categoryBreakdown = Array.from(breakdownMap.values())
        .map((c) => {
            const value = Math.round(c.value * 100) / 100;
            const pct = totalSpend > 0 ? Math.round((value / totalSpend) * 100) : 0;
            return { ...c, value, pct };
        })
        .filter((c) => c.value > 0)
        .sort((a, b) => b.value - a.value);

    return {
        totalSpend: Math.round(totalSpend * 100) / 100,
        unsettledTotal,
        settledRatio,
        memberStats,
        settlements,
        categoryBreakdown,
    };
}

const PASTEL_AVATAR_STYLES = [
    "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-200 dark:border-indigo-500/30",
    "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-500/30",
    "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-500/30",
    "bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-500/20 dark:text-rose-200 dark:border-rose-500/30",
    "bg-cyan-100 text-cyan-800 border-cyan-200 dark:bg-cyan-500/20 dark:text-cyan-200 dark:border-cyan-500/30",
    "bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-500/20 dark:text-violet-200 dark:border-violet-500/30",
    "bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-500/20 dark:text-teal-200 dark:border-teal-500/30",
    "bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200 dark:bg-fuchsia-500/20 dark:text-fuchsia-200 dark:border-fuchsia-500/30",
];

export function getAvatarStyle(name = "") {
    const clean = String(name).trim().toLowerCase();
    let hash = 0;
    for (let i = 0; i < clean.length; i++) {
        hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
    }
    return PASTEL_AVATAR_STYLES[hash % PASTEL_AVATAR_STYLES.length];
}