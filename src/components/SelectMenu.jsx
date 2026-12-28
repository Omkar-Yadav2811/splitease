import { useEffect, useRef, useState } from "react";

export default function SelectMenu({
  value,
  options,
  onChange,
  ariaLabel,
  placeholder = "Select...",
  size = "md", // "sm" | "md"
  menuClassName = "w-52",
  align = "left", // "left" | "right"
  className = "w-full",
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  const selectedOption = options.find((opt) => opt.value === value) || null;

  useEffect(() => {
    if (!open) return;

    function handleOutside(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    }

    function handleEsc(e) {
      if (e.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const triggerSizeClass =
    size === "sm"
      ? "px-2.5 py-1.5 text-xs rounded-xl"
      : "px-3 py-2 text-sm rounded-xl";

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 border border-slate-200 bg-slate-100/90 font-semibold text-slate-900 transition hover:border-indigo-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-100 ${triggerSizeClass}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selectedOption?.dotColor && (
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ background: selectedOption.dotColor }}
            />
          )}
          {selectedOption?.badge && (
            <span
              className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] font-bold ${selectedOption.badgeClass || ""}`}
            >
              {selectedOption.badge}
            </span>
          )}
          <span className="truncate">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <span className="shrink-0 text-[10px] text-slate-400">
          {open ? "▲" : "▼"}
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          className={`absolute top-full z-50 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-700 dark:bg-slate-900 ${
            align === "right" ? "right-0" : "left-0"
          } ${menuClassName}`}
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition ${
                  active
                    ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {opt.dotColor && (
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ background: opt.dotColor }}
                    />
                  )}
                  {opt.badge && (
                    <span
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] font-bold ${opt.badgeClass || ""}`}
                    >
                      {opt.badge}
                    </span>
                  )}
                  <span className="truncate">{opt.label}</span>
                </span>
                {active && (
                  <span className="shrink-0 text-indigo-600 dark:text-indigo-400">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}