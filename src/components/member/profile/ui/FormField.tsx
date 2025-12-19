import React from 'react';
import { FieldValidationMessage } from './ValidationFeedback';

interface FormFieldProps {
  label: string;
  required?: boolean;
  error?: string;
  success?: string;
  isValid?: boolean;
  children: React.ReactNode;
  className?: string;
  helpText?: string;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  required = false,
  error,
  success,
  isValid,
  children,
  className = '',
  helpText
}) => {
  return (
    <div className={className}>
      <label className="block text-sm font-medium text-gray-300 mb-2">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      
      {children}
      
      {helpText && (
        <p className="text-xs text-gray-400 mt-1">{helpText}</p>
      )}
      
      <FieldValidationMessage
        isValid={isValid}
        errorMessage={error}
        successMessage={success}
      />
    </div>
  );
};

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
  isLoading?: boolean;
}

export const FormInput: React.FC<FormInputProps> = ({
  error = false,
  isLoading = false,
  className = '',
  disabled,
  ...props
}) => {
  const baseClasses = "w-full px-3 py-3 sm:py-2 bg-gray-700/50 border rounded-lg text-white focus:outline-none focus:border-red-500 transition-all duration-300 text-base touch-manipulation hover:bg-gray-700/70 focus:scale-[1.02]";
  const errorClasses = error ? "border-red-500" : "border-gray-600";
  const loadingClasses = isLoading ? "opacity-50 cursor-wait" : "";
  
  return (
    <input
      className={`${baseClasses} ${errorClasses} ${loadingClasses} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    />
  );
};

interface FormTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
  isLoading?: boolean;
}

export const FormTextarea: React.FC<FormTextareaProps> = ({
  error = false,
  isLoading = false,
  className = '',
  disabled,
  ...props
}) => {
  const baseClasses = "w-full px-3 py-3 sm:py-2 bg-gray-700/50 border rounded-lg text-white focus:outline-none focus:border-red-500 transition-all duration-300 resize-none text-base touch-manipulation hover:bg-gray-700/70 focus:scale-[1.02]";
  const errorClasses = error ? "border-red-500" : "border-gray-600";
  const loadingClasses = isLoading ? "opacity-50 cursor-wait" : "";
  
  return (
    <textarea
      className={`${baseClasses} ${errorClasses} ${loadingClasses} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    />
  );
};
