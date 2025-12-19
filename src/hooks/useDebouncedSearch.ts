import { useState, useEffect, useRef, useCallback } from 'react';

export function useDebouncedSearch(value: string, delay: number = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Set new timeout
    timeoutRef.current = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // Cleanup function
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [value, delay]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return debouncedValue;
}

/**
 * Enhanced debounced search hook with immediate update capability
 * Useful for cases where you want to immediately clear search results
 */
export function useAdvancedDebouncedSearch(
  value: string, 
  delay: number = 300,
  options: {
    immediate?: boolean;
    minLength?: number;
  } = {}
) {
  const { immediate = false, minLength = 0 } = options;
  const [debouncedValue, setDebouncedValue] = useState(value);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const updateValue = useCallback((newValue: string) => {
    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // If immediate update is requested or value is below minimum length
    if (immediate || newValue.length < minLength) {
      setDebouncedValue(newValue);
      return;
    }

    // Set new timeout for debounced update
    timeoutRef.current = setTimeout(() => {
      setDebouncedValue(newValue);
    }, delay);
  }, [delay, immediate, minLength]);

  useEffect(() => {
    updateValue(value);
  }, [value, updateValue]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  // Manual trigger function for immediate updates
  const triggerImmediate = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setDebouncedValue(value);
  }, [value]);

  return {
    debouncedValue,
    triggerImmediate,
    isPending: debouncedValue !== value,
  };
}
