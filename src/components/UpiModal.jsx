import { buildUpiLink, formatMoney } from "../services/splitEngine";

export default function UpiModal({ transfer, currency, onClose, onCopy }) {
  if (!transfer) return null;

  const upiLink = buildUpiLink({
    upiId: transfer.toUpi,
    payeeName: transfer.toName,
    amount: transfer.amount,
    note: `SplitEase ${transfer.fromName} to ${transfer.toName}`,
  });

  // Free public QR endpoint that encodes the exact UPI payment link
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
    upiLink
  )}`;

  function copyValue(val, label) {
    navigator.clipboard?.writeText(val).catch(() => {});
    onCopy(`${label} copied`);
  }

  return (
    <div
      className="no-print fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-2xl dark:border-slate-700 dark:bg-[#0e131c]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Scan & Pay via UPI
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-0.5 text-sm text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
          <b>{transfer.fromName}</b> pays <b>{transfer.toName}</b>
        </p>
        <p className="tabular mt-0.5 text-2xl font-bold text-slate-900 dark:text-white">
          {formatMoney(transfer.amount, currency)}
        </p>

        <div className="my-4 inline-block rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <img
            src={qrUrl}
            alt={`UPI QR for ${transfer.toName}`}
            width={180}
            height={180}
            className="rounded-lg"
          />
        </div>

        <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900">
          <span className="truncate font-mono text-slate-700 dark:text-slate-300">
            {transfer.toUpi}
          </span>
          <button
            type="button"
            onClick={() => copyValue(transfer.toUpi, "UPI ID")}
            className="shrink-0 font-bold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Copy ID
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => copyValue(upiLink, "UPI link")}
            className="flex-1 rounded-xl border border-slate-200 bg-slate-100 py-2 text-xs font-semibold transition hover:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
          >
            Copy Link
          </button>
          <a
            href={upiLink}
            className="flex-1 rounded-xl bg-indigo-600 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
          >
            Open App
          </a>
        </div>
      </div>
    </div>
  );
}