import { AlertCircle, CheckCircle } from 'lucide-react';
import React from 'react';

interface ValidationFeedbackProps {
  type: 'error' | 'success' | 'warning';
  message: string;
  className?: string;
}

export const ValidationFeedback: React.FC<ValidationFeedbackProps> = ({
  type,
  message,
  className = ''
}) => {
  const styles = {
    error: {
      container: 'bg-red-500/10 border-red-500/30 text-red-400',
      icon: 'text-red-400',
      IconComponent: AlertCircle
    },
    success: {
      container: 'bg-green-500/10 border-green-500/30 text-green-400',
      icon: 'text-green-400',
      IconComponent: CheckCircle
    },
    warning: {
      container: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400',
      icon: 'text-yellow-400',
      IconComponent: AlertCircle
    }
  };

  const style = styles[type];
  const { IconComponent } = style;

  return (
    <div className={`flex items-center gap-2 p-2 rounded-lg border text-sm ${style.container} ${className}`}>
      <IconComponent className={`h-4 w-4 flex-shrink-0 ${style.icon}`} />
      <span>{message}</span>
    </div>
  );
};

export const FieldValidationMessage: React.FC<{
  isValid?: boolean;
  errorMessage?: string;
  successMessage?: string;
  className?: string;
}> = ({
  isValid,
  errorMessage,
  successMessage,
  className = ''
}) => {
  if (isValid === undefined) return null;

  return (
    <div className={`mt-1 ${className}`}>
      {isValid ? (
        successMessage && (
          <ValidationFeedback type="success" message={successMessage} />
        )
      ) : (
        errorMessage && (
          <ValidationFeedback type="error" message={errorMessage} />
        )
      )}
    </div>
  );
};
