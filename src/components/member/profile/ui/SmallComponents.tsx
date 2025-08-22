import React from "react";

interface RowProps {
  label: string;
  value: string;
}

export const Row: React.FC<RowProps> = ({ label, value }) => (
  <div className="flex items-center justify-between">
    <dt className="text-zinc-500">{label}</dt>
    <dd className="font-medium text-zinc-900 dark:text-zinc-100">{value}</dd>
  </div>
);

export const CameraBadge: React.FC = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
    <path d="M9.5 3h5l1 2H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h3l1-2Zm2.5 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z" />
  </svg>
);
