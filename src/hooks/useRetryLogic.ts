import { useState, useCallback } from 'react';

interface RetryOptions {
  maxRetries?: number;
  baseDelay?: number;
  maxDelay?: number;
  onRetry?: (attempt: number) => void;
  onMaxRetriesReached?: () => void;
}

export function useRetryLogic(options: RetryOptions = {}) {
  const {
    maxRetries = 3,
    baseDelay = 1000,
    maxDelay = 30000,
    onRetry,
    onMaxRetriesReached
  } = options;

  const [retryCount, setRetryCount] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);

  const calculateDelay = useCallback((attempt: number) => {
    return Math.min(baseDelay * Math.pow(2, attempt), maxDelay);
  }, [baseDelay, maxDelay]);

  const retry = useCallback(async (operation: () => Promise<any>) => {
    if (retryCount >= maxRetries) {
      onMaxRetriesReached?.();
      return;
    }

    setIsRetrying(true);
    const delay = calculateDelay(retryCount);
    
    try {
      await new Promise(resolve => setTimeout(resolve, delay));
      const result = await operation();
      setRetryCount(0); // Reset on success
      setIsRetrying(false);
      return result;
    } catch (error) {
      const newRetryCount = retryCount + 1;
      setRetryCount(newRetryCount);
      setIsRetrying(false);
      
      onRetry?.(newRetryCount);
      
      if (newRetryCount >= maxRetries) {
        onMaxRetriesReached?.();
      }
      
      throw error;
    }
  }, [retryCount, maxRetries, calculateDelay, onRetry, onMaxRetriesReached]);

  const reset = useCallback(() => {
    setRetryCount(0);
    setIsRetrying(false);
  }, []);

  return {
    retry,
    reset,
    retryCount,
    isRetrying,
    canRetry: retryCount < maxRetries,
    nextDelay: calculateDelay(retryCount)
  };
}
