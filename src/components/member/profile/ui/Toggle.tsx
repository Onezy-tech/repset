import React from "react";
import clsx from "clsx";

interface ToggleProps {
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}

export const Toggle: React.FC<ToggleProps> = ({ checked, onChange, disabled }) => (
  <button
    type="button"
    onClick={() => !disabled && onChange(!checked)}
    className={clsx(
      "inline-flex h-6 w-11 items-center rounded-full transition",
      checked ? "bg-emerald-500" : "bg-zinc-300 dark:bg-zinc-700",
      disabled && "opacity-60 cursor-not-allowed"
    )}
    aria-pressed={checked}
  >
    <span
      className={clsx(
        "inline-block h-5 w-5 rounded-full bg-white translate-x-0.5 transition",
        checked && "translate-x-[22px]"
      )}
    />
  </button>
);

interface NotifyRowProps {
  title: string;
  subtitle: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}

export const NotifyRow: React.FC<NotifyRowProps> = ({
  title,
  subtitle,
  value,
  onChange,
  disabled,
}) => (
  <div className="flex items-center justify-between rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/40 px-4 py-3">
    <div>
      <div className="font-medium text-zinc-900 dark:text-zinc-100">{title}</div>
      <div className="text-sm text-zinc-500">{subtitle}</div>
    </div>
    <Toggle checked={value} onChange={onChange} disabled={disabled} />
  </div>
);
