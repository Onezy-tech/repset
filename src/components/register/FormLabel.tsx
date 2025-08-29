'use client';

interface FormLabelProps {
  children: React.ReactNode;
  required?: boolean;
  className?: string;
}

export default function FormLabel({ children, required = false, className = "" }: FormLabelProps) {
  return (
    <label className={`block text-white font-bold mb-2 ${className}`}>
      {children}
      {required && <span className="text-red-400 ml-1">*</span>}
    </label>
  );
}