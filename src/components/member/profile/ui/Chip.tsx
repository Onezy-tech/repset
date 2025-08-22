import React from "react";
import clsx from "clsx";

interface ChipProps {
  selected?: boolean;
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}

export const Chip: React.FC<ChipProps> = ({ selected, children, onClick, disabled }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={clsx(
      "px-3 py-1.5 rounded-full text-sm border transition",
      selected
        ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-800"
        : "bg-zinc-50 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
      disabled && "opacity-60 cursor-not-allowed"
    )}
  >
    {children}
  </button>
);
