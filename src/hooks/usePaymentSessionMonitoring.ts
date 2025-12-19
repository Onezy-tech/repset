/**
 * Payment Session Monitoring Hook
 * Client-side hook for browser closure detection and session management
 * Requirements: 10.2 - Browser closure handling during payment processing
 */

import { logger } from '@/lib/logger';
import { useCallback, useEffect, useRef } from 'react';
import { api } from '../trpc';

export interface PaymentSessionConfig {
    paymentId?: string;
    orderId?: string;
    subscriptionId?: string;
    onBrowserClosure?: () => void;
    onSessionError?: (error: string) => void;
}

export interface PaymentSessionMonitoring {
    sessionId: string | null;
    isActive: boolean;
    startSession: (config: PaymentSessionConfig) => Promise<void>;
    updateSession: (updates: Partial<PaymentSessionConfig>) => void;
    completeSession: () => Promise<void>;
    cleanup: () => void;
}

/**
 * Hook for monitoring payment sessions and detecting browser closure
 */
export function usePaymentSessionMonitoring(): PaymentSessionMonitoring {
    const sessionIdRef = useRef<string | null>(null);
    const configRef = useRef<PaymentSessionConfig>({});
    const heartbeatIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const isActiveRef = useRef(false);

    // tRPC mutations
    const startSessionMutation = api.edgeCaseRecovery.startPaymentSession.useMutation();
    const updateActivityMutation = api.edgeCaseRecovery.updateSessionActivity.useMutation();
    const completeSessionMutation = api.edgeCaseRecovery.completePaymentSession.useMutation();

    /**
     * Start payment session monitoring
     */
    const startSession = useCallback(async (config: PaymentSessionConfig) => {
        try {
            if (isActiveRef.current) {
                logger.warn('Payment session already active, stopping previous session');
                await completeSession();
            }

            configRef.current = config;

            const result = await startSessionMutation.mutateAsync({
                paymentId: config.paymentId,
                orderId: config.orderId,
                subscriptionId: config.subscriptionId,
            });

            if (result.success && result.sessionId) {
                sessionIdRef.current = result.sessionId;
                isActiveRef.current = true;

                // Start heartbeat
                startHeartbeat(result.heartbeatInterval || 30000);

                // Setup browser closure detection
                setupBrowserClosureDetection();

                logger.info('Payment session monitoring started', {
                    sessionId: result.sessionId,
                    paymentId: config.paymentId,
                });
            } else {
                throw new Error(result.error || 'Failed to start session');
            }
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            logger.error('Failed to start payment session', { error: errorMessage });

            if (config.onSessionError) {
                config.onSessionError(errorMessage);
            }
        }
    }, [startSessionMutation]);

    /**
     * Update session with new information
     */
    const updateSession = useCallback((updates: Partial<PaymentSessionConfig>) => {
        configRef.current = { ...configRef.current, ...updates };

        // Send immediate heartbeat with updates
        if (sessionIdRef.current && isActiveRef.current) {
            updateActivityMutation.mutate({
                sessionId: sessionIdRef.current,
                paymentId: updates.paymentId || configRef.current.paymentId,
                orderId: updates.orderId || configRef.current.orderId,
            });
        }
    }, [updateActivityMutation]);

    /**
     * Complete payment session
     */
    const completeSession = useCallback(async () => {
        try {
            if (sessionIdRef.current && isActiveRef.current) {
                await completeSessionMutation.mutateAsync({
                    sessionId: sessionIdRef.current,
                });

                logger.info('Payment session completed', {
                    sessionId: sessionIdRef.current,
                });
            }
        } catch (error) {
            logger.error('Failed to complete payment session', {
                error: error instanceof Error ? error.message : error,
                sessionId: sessionIdRef.current,
            });
        } finally {
            cleanup();
        }
    }, [completeSessionMutation]);

    /**
     * Cleanup session monitoring
     */
    const cleanup = useCallback(() => {
        // Clear heartbeat
        if (heartbeatIntervalRef.current) {
            clearInterval(heartbeatIntervalRef.current);
            heartbeatIntervalRef.current = null;
        }

        // Remove event listeners
        if (typeof window !== 'undefined') {
            window.removeEventListener('beforeunload', handleBeforeUnload);
            window.removeEventListener('pagehide', handlePageHide);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        }

        // Reset state
        sessionIdRef.current = null;
        isActiveRef.current = false;
        configRef.current = {};

        logger.debug('Payment session monitoring cleanup completed');
    }, []);

    /**
     * Start heartbeat interval
     */
    const startHeartbeat = useCallback((interval: number) => {
        if (heartbeatIntervalRef.current) {
            clearInterval(heartbeatIntervalRef.current);
        }

        heartbeatIntervalRef.current = setInterval(() => {
            if (sessionIdRef.current && isActiveRef.current) {
                updateActivityMutation.mutate({
                    sessionId: sessionIdRef.current,
                    paymentId: configRef.current.paymentId,
                    orderId: configRef.current.orderId,
                });
            }
        }, interval);
    }, [updateActivityMutation]);

    /**
     * Handle browser beforeunload event
     */
    const handleBeforeUnload = useCallback((event: BeforeUnloadEvent) => {
        if (sessionIdRef.current && isActiveRef.current) {
            // Send synchronous beacon for browser closure
            navigator.sendBeacon('/api/trpc/edgeCaseRecovery.updateSessionActivity', JSON.stringify({
                sessionId: sessionIdRef.current,
                paymentId: configRef.current.paymentId,
                orderId: configRef.current.orderId,
                browserClosing: true,
            }));

            // Trigger callback
            if (configRef.current.onBrowserClosure) {
                configRef.current.onBrowserClosure();
            }
        }
    }, []);

    /**
     * Handle page hide event (more reliable than beforeunload)
     */
    const handlePageHide = useCallback(() => {
        if (sessionIdRef.current && isActiveRef.current) {
            // Send beacon for page hide
            navigator.sendBeacon('/api/trpc/edgeCaseRecovery.updateSessionActivity', JSON.stringify({
                sessionId: sessionIdRef.current,
                paymentId: configRef.current.paymentId,
                orderId: configRef.current.orderId,
                browserClosing: true,
            }));

            // Trigger callback
            if (configRef.current.onBrowserClosure) {
                configRef.current.onBrowserClosure();
            }
        }
    }, []);

    /**
     * Handle visibility change event
     */
    const handleVisibilityChange = useCallback(() => {
        if (document.visibilityState === 'visible' && sessionIdRef.current && isActiveRef.current) {
            // Page became visible, send heartbeat
            updateActivityMutation.mutate({
                sessionId: sessionIdRef.current,
                paymentId: configRef.current.paymentId,
                orderId: configRef.current.orderId,
            });
        }
    }, [updateActivityMutation]);

    /**
     * Setup browser closure detection event listeners
     */
    const setupBrowserClosureDetection = useCallback(() => {
        if (typeof window === 'undefined') return;

        // Add event listeners
        window.addEventListener('beforeunload', handleBeforeUnload);
        window.addEventListener('pagehide', handlePageHide);
        document.addEventListener('visibilitychange', handleVisibilityChange);
    }, [handleBeforeUnload, handlePageHide, handleVisibilityChange]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            cleanup();
        };
    }, [cleanup]);

    return {
        sessionId: sessionIdRef.current,
        isActive: isActiveRef.current,
        startSession,
        updateSession,
        completeSession,
        cleanup,
    };
}

/**
 * Hook for retrying subscription activation
 */
export function useSubscriptionActivationRetry() {
    const retryMutation = api.edgeCaseRecovery.retrySubscriptionActivation.useMutation();

    const retryActivation = useCallback(async (subscriptionId: string) => {
        try {
            const result = await retryMutation.mutateAsync({ subscriptionId });

            if (result.success) {
                logger.info('Subscription activation retry initiated', { subscriptionId });
                return { success: true, message: result.message };
            } else {
                throw new Error(result.error);
            }
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            logger.error('Failed to retry subscription activation', {
                error: errorMessage,
                subscriptionId,
            });

            return { success: false, error: errorMessage };
        }
    }, [retryMutation]);

    return {
        retryActivation,
        isLoading: retryMutation.isLoading,
        error: retryMutation.error,
    };
}

/**
 * Hook for admin edge case recovery operations
 */
export function useEdgeCaseRecoveryAdmin() {
    const consistencyCheckMutation = api.edgeCaseRecovery.performConsistencyCheck.useMutation();
    const reconciliationMutation = api.edgeCaseRecovery.performPaymentReconciliation.useMutation();
    const sessionStatsQuery = api.edgeCaseRecovery.getSessionStatistics.useQuery();
    const cleanupSessionsMutation = api.edgeCaseRecovery.cleanupAbandonedSessions.useMutation();

    const performConsistencyCheck = useCallback(async () => {
        try {
            const result = await consistencyCheckMutation.mutateAsync();
            return result;
        } catch (error) {
            logger.error('Failed to perform consistency check', {
                error: error instanceof Error ? error.message : error,
            });
            throw error;
        }
    }, [consistencyCheckMutation]);

    const performReconciliation = useCallback(async () => {
        try {
            const result = await reconciliationMutation.mutateAsync();
            return result;
        } catch (error) {
            logger.error('Failed to perform reconciliation', {
                error: error instanceof Error ? error.message : error,
            });
            throw error;
        }
    }, [reconciliationMutation]);

    const cleanupAbandonedSessions = useCallback(async () => {
        try {
            const result = await cleanupSessionsMutation.mutateAsync();
            return result;
        } catch (error) {
            logger.error('Failed to cleanup abandoned sessions', {
                error: error instanceof Error ? error.message : error,
            });
            throw error;
        }
    }, [cleanupSessionsMutation]);

    return {
        performConsistencyCheck,
        performReconciliation,
        cleanupAbandonedSessions,
        sessionStats: sessionStatsQuery.data,
        isLoadingStats: sessionStatsQuery.isLoading,
        isPerformingCheck: consistencyCheckMutation.isLoading,
        isPerformingReconciliation: reconciliationMutation.isLoading,
        isCleaningUp: cleanupSessionsMutation.isLoading,
    };
}
