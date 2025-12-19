interface SubscriptionErrorProps {
  error: string;
  onRetry: () => void;
  isRetrying?: boolean;
}

export function SubscriptionError({ 
  error, 
  onRetry, 
  isRetrying = false 
}: SubscriptionErrorProps) {
  return (
    <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-red-800/50 p-6">
      <div className="flex items-center justify-center mb-4">
        <i className="ri-error-warning-line text-red-400 text-5xl"></i>
      </div>
      
      <div className="text-center">
        <h3 className="text-lg font-semibold text-white mb-2">
          Unable to Load Subscription
        </h3>
        
        <p className="text-gray-400 mb-4">
          {error || 'Something went wrong while loading your subscription details.'}
        </p>
        
        <button
          onClick={onRetry}
          disabled={isRetrying}
          className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <i className={`ri-refresh-line mr-2 ${isRetrying ? 'animate-spin' : ''}`}></i>
          {isRetrying ? 'Retrying...' : 'Try Again'}
        </button>
        
        <p className="text-sm text-gray-500 mt-3">
          If the problem persists, please contact support.
        </p>
      </div>
    </div>
  );
}
