import React from "react";

type FormLabelProps = {
  label: string;
  error?: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
};

export const FormLabel: React.FC<FormLabelProps> = ({
  label,
  error,
  required,
  hint,
  children,
}) => {
  return (
    <div className="mb-4">
      <label className="block font-medium text-gray-700 mb-1">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
        {hint && <span className="ml-2 text-xs text-gray-400">{hint}</span>}
      </label>
      {children}
      {error && (
        <p className="mt-1 text-xs text-red-500 font-medium">{error}</p>
      )}
    </div>
  );
};
