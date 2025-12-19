/**
 * React Hook for Razorpay CSP Integration
 * 
 * This hook provides easy integration with the Razorpay CSP handler,
 * managing script loading, CSP compliance, and error handling.
 */

import { razorpayCSPHandler, type RazorpayCSPStatus } from '@/lib/csp/razorpay-csp-handler';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface UseRazorpayCSPOptions {
    autoLoad?: boolean;
    onLoad?: (success: boolean) => void;
    onError?: (error: string) => void;
    onCSPViolation?: (violation: string) => void;
}

export interface UseRazorpayCSPReturn {
    isLoaded: boolean;
    isLoading: boolean;
    error: string | null;
    status: RazorpayCSPStatus;
    loadScript: () => Promise<boolean>;
    testCSP: () => Promise<{ passed: boolean; results: any[] }>;
    retry: () => Promise<boolean>;
    clearError: () => void;
}

export function useRazorpayCSP(options: UseRazorpayCSPOptions = {}): UseRazorpayCSPReturn {
    const { autoLoad = true, onLoad, onError, onCSPViolation } = options;

    const [isLoaded, setIsLoaded] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [status, setStatus] = useState<RazorpayCSPStatus>({
        scriptLoaded: false,
        cspCompliant: true,
        integrityVerified: false,
        fallbackUsed: false,
        errors: [],
        warnings: []
    });

    // Update status from CSP handler
    const updateStatus = useCallback(() => {
        const currentStatus = razorpayCSPHandler.getStatus();
        setStatus(prevStatus => {
            // Only update if status actually changed to prevent unnecessary re-renders
            if (JSON.stringify(prevStatus) === JSON.stringify(currentStatus)) {
                return prevStatus;
            }
            return currentStatus;
        });

        // Check for CSP violations
        if (!currentStatus.cspCompliant && currentStatus.errors.length > 0) {
            const cspErrors = currentStatus.errors.filter(err => err.includes('CSP'));
            if (cspErrors.length > 0) {
                onCSPViolationRef.current?.(cspErrors.join(', '));
            }
        }
    }, []);

    // Load Razorpay script
    const loadScript = useCallback(async (): Promise<boolean> => {
        if (isLoading) {
            return false;
        }

        setIsLoading(true);
        setError(null);

        try {
            const success = await razorpayCSPHandler.loadRazorpayScript();

            setIsLoaded(success);
            updateStatusRef.current();

            if (success) {
                onLoadRef.current?.(true);
            } else {
                const currentStatus = razorpayCSPHandler.getStatus();
                const errorMessage = currentStatus.errors.length > 0
                    ? currentStatus.errors[0] ?? 'Failed to load Razorpay script'
                    : 'Failed to load Razorpay script';
                setError(errorMessage);
                onErrorRef.current?.(errorMessage);
                onLoadRef.current?.(false);
            }

            return success;
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
            setError(errorMessage);
            setIsLoaded(false);
            updateStatusRef.current();
            onErrorRef.current?.(errorMessage);
            onLoadRef.current?.(false);
            return false;
        } finally {
            setIsLoading(false);
        }
    }, [isLoading]);

    // Test CSP configuration
    const testCSP = useCallback(async () => {
        return await razorpayCSPHandler.testCSPConfiguration();
    }, []);

    // Retry loading with fresh attempt
    const retry = useCallback(async (): Promise<boolean> => {
        razorpayCSPHandler.clearLoadPromise();
        setError(null);
        return await loadScript();
    }, [loadScript]);

    // Clear error state
    const clearError = useCallback(() => {
        setError(null);
    }, []);

    // Use refs to store callbacks to prevent dependency changes from causing infinite loops
    const onLoadRef = useRef(onLoad);
    const onErrorRef = useRef(onError);
    const onCSPViolationRef = useRef(onCSPViolation);
    const updateStatusRef = useRef(updateStatus);
    
    // Update refs when callbacks change
    useEffect(() => {
        onLoadRef.current = onLoad;
        onErrorRef.current = onError;
        onCSPViolationRef.current = onCSPViolation;
        updateStatusRef.current = updateStatus;
    }, [onLoad, onError, onCSPViolation, updateStatus]);

    // Check if already loaded on mount
    useEffect(() => {
        const alreadyLoaded = razorpayCSPHandler.isRazorpayLoaded();
        if (alreadyLoaded) {
            setIsLoaded(true);
            updateStatusRef.current();
            onLoadRef.current?.(true);
            return; // Early return for clarity
        }
        
        if (autoLoad) {
            // Use a stable reference to avoid infinite loops
            let cancelled = false;
            const load = async () => {
                if (cancelled) return;
                
                setIsLoading(true);
                setError(null);

                try {
                    const success = await razorpayCSPHandler.loadRazorpayScript();
                    if (cancelled) return;

                    setIsLoaded(success);
                    updateStatusRef.current();

                    if (success) {
                        onLoadRef.current?.(true);
                    } else {
                        const currentStatus = razorpayCSPHandler.getStatus();
                        const errorMessage = currentStatus.errors.length > 0
                            ? currentStatus.errors[0] ?? 'Failed to load Razorpay script'
                            : 'Failed to load Razorpay script';
                        setError(errorMessage);
                        onLoadRef.current?.(false);
                    }
                } catch (err) {
                    if (cancelled) return;
                    
                    const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
                    setError(errorMessage);
                    setIsLoaded(false);
                    updateStatusRef.current();
                    onLoadRef.current?.(false);
                } finally {
                    if (!cancelled) {
                        setIsLoading(false);
                    }
                }
            };
            
            load();
            
            return () => {
                cancelled = true;
            };
        }
        
        // Explicit return for the case when neither alreadyLoaded nor autoLoad is true
        return undefined;
    }, [autoLoad]);

    // Monitor status changes
    useEffect(() => {
        const interval = setInterval(() => {
            if (isLoaded || isLoading) {
                updateStatusRef.current();
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [isLoaded, isLoading]); // Removed updateStatus dependency

    return {
        isLoaded,
        isLoading,
        error,
        status,
        loadScript,
        testCSP,
        retry,
        clearError
    };
}

// Hook for CSP testing and monitoring
export function useRazorpayCSPMonitoring() {
    const [testResults, setTestResults] = useState<any>(null);
    const [isTestingCSP, setIsTestingCSP] = useState(false);

    const runCSPTest = useCallback(async () => {
        setIsTestingCSP(true);
        try {
            const results = await razorpayCSPHandler.testCSPConfiguration();
            setTestResults(results);
            return results;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('CSP test failed:', error);
            return null;
        } finally {
            setIsTestingCSP(false);
        }
    }, []);

    const getRecommendations = useCallback(() => {
        return razorpayCSPHandler.getCSPRecommendations();
    }, []);

    return {
        testResults,
        isTestingCSP,
        runCSPTest,
        getRecommendations
    };
}
