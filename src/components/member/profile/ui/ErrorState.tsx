import { AlertCircle, RefreshCw } from 'lucide-react';
import React from 'react';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = "Something went wrong",
  message = "An error occurred while loading the data.",
  onRetry,
  className = '',
  size = 'md'
}) => {
  const sizeClasses = {
    sm: {
      container: 'p-3',
      icon: 'h-4 w-4',
      title: 'text-sm',
      message: 'text-xs',
      button: 'px-2 py-1 text-xs'
    },
    md: {
      container: 'p-4',
      icon: 'h-5 w-5',
      title: 'text-base',
      message: 'text-sm',
      button: 'px-3 py-2 text-sm'
    },
    lg: {
      container: 'p-6',
      icon: 'h-6 w-6',
      title: 'text-lg',
      message: 'text-base',
      button: 'px-4 py-2 text-base'
    }
  };

  const classes = sizeClasses[size];

  return (
    <div className={`bg-gradient-to-br from-red-800/50 to-red-900/50 backdrop-blur-lg border border-red-700/50 rounded-xl ${classes.container} ${className}`}>
      <div className="flex items-start gap-3">
        <AlertCircle className={`${classes.icon} text-red-400 flex-shrink-0 mt-0.5`} />
        <div className="flex-1 min-w-0">
          <h3 className={`font-medium text-red-300 ${classes.title}`}>
            {title}
          </h3>
          <p className={`text-red-200 mt-1 ${classes.message}`}>
            {message}
          </p>
          {onRetry && (
            <button
              onClick={onRetry}
              className={`mt-3 inline-flex items-center gap-2 ${classes.button} bg-red-600 hover:bg-red-700 rounded-lg text-white font-medium transition-all duration-300 hover:scale-105 touch-manipulation`}
            >
              <RefreshCw className="h-3 w-3 hover:rotate-180 transition-transform duration-300" />
              Try Again
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const InlineErrorMessage: React.FC<{ message: string; className?: string }> = ({ 
  message, 
  className = '' 
}) => (
  <div className={`flex items-center gap-2 text-red-400 text-sm ${className}`}>
    <AlertCircle className="h-3 w-3 flex-shrink-0" />
    <span>{message}</span>
  </div>
);
