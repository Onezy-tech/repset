import React from "react";
import clsx from "clsx";

const baseControl =
  "w-full rounded-lg border px-3 py-2 transition text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 " +
  "bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 " +
  "disabled:opacity-100 disabled:bg-zinc-50 dark:disabled:bg-zinc-800 " +
  "disabled:text-zinc-900 dark:disabled:text-zinc-100 disabled:cursor-not-allowed disabled:placeholder:text-zinc-400";

export const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <label className="block text-sm font-medium text-zinc-800 dark:text-zinc-200 mb-1">
    {children}
  </label>
);

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({
  disabled,
  className,
  ...props
}) => (
  <input 
    {...props} 
    disabled={disabled} 
    className={clsx(baseControl, className)} 
  />
);

export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({
  disabled,
  className,
  children,
  ...props
}) => (
  <select
    {...props}
    disabled={disabled}
    className={clsx(baseControl, "pr-8", className)}
  >
    {children}
  </select>
);

export const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({
  disabled,
  className,
  ...props
}) => (
  <textarea
    {...props}
    disabled={disabled}
    className={clsx(baseControl, "min-h-[72px]", className)}
  />
);
