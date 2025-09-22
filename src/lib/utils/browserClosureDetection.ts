/**
 * Browser Closure Detection Utility
 * Detects browser closure during payment processing and triggers recovery
 * Requirements: 10.2 - Browser closure handling during payment processing
 */

import { logger } from "@/lib/logger";

export interface PaymentSession {
    sessionId: string;
    userId: string;
    paymentId?: string;
    orderId?: string;
    subscriptionId?: string;
    startTime: Date;
    lastActivity: Date;
    status: 'active' | 'completed' | 'abandoned' | 'recovered';
}

export interface BrowserClosureDetectionConfig {
    heartbeatInterval: number; // milliseconds
    abandonmentTimeout: number; // milliseconds
    recoveryCheckInterval: number; // milliseconds
    maxRecoveryAttempts: number;
}

/**
 * Browser Closure Detection Class
 * Monitors payment sessions and detects browser closures
 */
export class BrowserClosureDetection {
    private sessions: Map<string, PaymentSession> = new Map();
    private heartbeatTimers: Map<string, NodeJS.Timeout> = new Map();
    private recoveryTimers: Map<string, NodeJS.Timeout> = new Map();

    private readonly config: BrowserClosureDetectionConfig = {
        heartbeatInterval: 30000, // 30 seconds
        abandonmentTimeout: 300000, // 5 minutes
        recoveryCheckInterval: 60000, // 1 minute
        maxRecoveryAttempts: 3
    };

    private onBrowserClosureCallback?: (session: PaymentSession) => Promise<void>;

    /**
     * Initialize browser closure detection
     */
    constructor(config?: Partial<BrowserClosureDetectionConfig>) {
        if (config) {
            this.config = { ...this.config, ...config };
        }

        // Start periodic cleanup of old sessions
        this.startPeriodicCleanup();
    }

    /**
     * Set callback for browser closure events
     */
    onBrowserClosure(callback: (session: PaymentSession) => Promise<void>): void {
        this.onBrowserClosureCallback = callback;
    }

    /**
     * Start monitoring a payment session
     */
    startSession(sessionData: Omit<PaymentSession, 'startTime' | 'lastActivity' | 'status'>): string {
        const session: PaymentSession = {
            ...sessionData,
            startTime: new Date(),
            lastActivity: new Date(),
            status: 'active'
        };

        this.sessions.set(session.sessionId, session);

        // Start heartbeat monitoring
        this.startHeartbeatMonitoring(session.sessionId);

        logger.info("Payment session started", {
            sessionId: session.sessionId,
            userId: session.userId,
            paymentId: session.paymentId
        });

        return session.sessionId;
    }

    /**
     * Update session activity (heartbeat)
     */
    updateActivity(sessionId: string, data?: Partial<PaymentSession>): boolean {
        const session = this.sessions.get(sessionId);

        if (!session) {
            logger.warn("Attempted to update non-existent session", { sessionId });
            return false;
        }

        // Update session data
        const updatedSession = {
            ...session,
            ...data,
            lastActivity: new Date()
        };

        this.sessions.set(sessionId, updatedSession);

        logger.debug("Session activity updated", {
            sessionId,
            userId: session.userId,
            status: updatedSession.status
        });

        return true;
    }

    /**
     * Complete a payment session
     */
    completeSession(sessionId: string): boolean {
        const session = this.sessions.get(sessionId);

        if (!session) {
            logger.warn("Attempted to complete non-existent session", { sessionId });
            return false;
        }

        // Update session status
        session.status = 'completed';
        this.sessions.set(sessionId, session);

        // Clean up timers
        this.cleanupSessionTimers(sessionId);

        logger.info("Payment session completed", {
            sessionId,
            userId: session.userId,
            duration: Date.now() - session.startTime.getTime()
        });

        // Remove session after a delay to allow for any final processing
        setTimeout(() => {
            this.sessions.delete(sessionId);
        }, 60000); // 1 minute

        return true;
    }

    /**
     * Abandon a session (browser closure detected)
     */
    async abandonSession(sessionId: string): Promise<void> {
        const session = this.sessions.get(sessionId);

        if (!session || session.status !== 'active') {
            return;
        }

        logger.warn("Browser closure detected for payment session", {
            sessionId,
            userId: session.userId,
            paymentId: session.paymentId,
            timeSinceLastActivity: Date.now() - session.lastActivity.getTime()
        });

        // Update session status
        session.status = 'abandoned';
        this.sessions.set(sessionId, session);

        // Clean up timers
        this.cleanupSessionTimers(sessionId);

        // Trigger browser closure callback
        if (this.onBrowserClosureCallback) {
            try {
                await this.onBrowserClosureCallback(session);
            } catch (error) {
                logger.error("Browser closure callback failed", {
                    error: error instanceof Error ? error.message : error,
                    sessionId
                });
            }
        }

        // Start recovery monitoring
        this.startRecoveryMonitoring(sessionId);
    }

    /**
     * Start heartbeat monitoring for a session
     */
    private startHeartbeatMonitoring(sessionId: string): void {
        const timer = setInterval(() => {
            const session = this.sessions.get(sessionId);

            if (!session || session.status !== 'active') {
                this.cleanupSessionTimers(sessionId);
                return;
            }

            const timeSinceLastActivity = Date.now() - session.lastActivity.getTime();

            if (timeSinceLastActivity > this.config.abandonmentTimeout) {
                // Session abandoned
                this.abandonSession(sessionId);
            }
        }, this.config.heartbeatInterval);

        this.heartbeatTimers.set(sessionId, timer);
    }

    /**
     * Start recovery monitoring for abandoned session
     */
    private startRecoveryMonitoring(sessionId: string): void {
        let recoveryAttempts = 0;

        const recoveryTimer = setInterval(async () => {
            const session = this.sessions.get(sessionId);

            if (!session || session.status === 'recovered' || session.status === 'completed') {
                this.cleanupRecoveryTimer(sessionId);
                return;
            }

            recoveryAttempts++;

            if (recoveryAttempts > this.config.maxRecoveryAttempts) {
                logger.info("Recovery attempts exhausted for abandoned session", {
                    sessionId,
                    recoveryAttempts
                });
                this.cleanupRecoveryTimer(sessionId);
                return;
            }

            // Check if payment was completed despite browser closure
            const recoveryResult = await this.checkPaymentRecovery(session);

            if (recoveryResult.recovered) {
                session.status = 'recovered';
                this.sessions.set(sessionId, session);

                logger.info("Payment recovered after browser closure", {
                    sessionId,
                    userId: session.userId,
                    paymentId: session.paymentId,
                    recoveryAttempts
                });

                this.cleanupRecoveryTimer(sessionId);
            }
        }, this.config.recoveryCheckInterval);

        this.recoveryTimers.set(sessionId, recoveryTimer);
    }

    /**
     * Check if payment was recovered after browser closure
     */
    private async checkPaymentRecovery(session: PaymentSession): Promise<{
        recovered: boolean;
        paymentStatus?: string;
    }> {
        try {
            if (!session.paymentId) {
                return { recovered: false };
            }

            // This would typically make an API call to check payment status
            // For now, we'll simulate the check

            // In a real implementation, you would:
            // 1. Check local database for payment completion
            // 2. Check with payment gateway (Razorpay) for payment status
            // 3. Verify subscription activation if applicable

            logger.debug("Checking payment recovery", {
                sessionId: session.sessionId,
                paymentId: session.paymentId
            });

            // Placeholder for actual recovery check
            return { recovered: false };

        } catch (error) {
            logger.error("Failed to check payment recovery", {
                error: error instanceof Error ? error.message : error,
                sessionId: session.sessionId
            });

            return { recovered: false };
        }
    }

    /**
     * Clean up session timers
     */
    private cleanupSessionTimers(sessionId: string): void {
        const heartbeatTimer = this.heartbeatTimers.get(sessionId);
        if (heartbeatTimer) {
            clearInterval(heartbeatTimer);
            this.heartbeatTimers.delete(sessionId);
        }

        this.cleanupRecoveryTimer(sessionId);
    }

    /**
     * Clean up recovery timer
     */
    private cleanupRecoveryTimer(sessionId: string): void {
        const recoveryTimer = this.recoveryTimers.get(sessionId);
        if (recoveryTimer) {
            clearInterval(recoveryTimer);
            this.recoveryTimers.delete(sessionId);
        }
    }

    /**
     * Start periodic cleanup of old sessions
     */
    private startPeriodicCleanup(): void {
        setInterval(() => {
            const now = Date.now();
            const maxAge = 24 * 60 * 60 * 1000; // 24 hours

            for (const [sessionId, session] of this.sessions.entries()) {
                const age = now - session.startTime.getTime();

                if (age > maxAge) {
                    logger.debug("Cleaning up old session", {
                        sessionId,
                        age: Math.round(age / 1000 / 60), // minutes
                        status: session.status
                    });

                    this.cleanupSessionTimers(sessionId);
                    this.sessions.delete(sessionId);
                }
            }
        }, 60 * 60 * 1000); // Run every hour
    }

    /**
     * Get session information
     */
    getSession(sessionId: string): PaymentSession | null {
        return this.sessions.get(sessionId) || null;
    }

    /**
     * Get all active sessions
     */
    getActiveSessions(): PaymentSession[] {
        return Array.from(this.sessions.values()).filter(s => s.status === 'active');
    }

    /**
     * Get abandoned sessions
     */
    getAbandonedSessions(): PaymentSession[] {
        return Array.from(this.sessions.values()).filter(s => s.status === 'abandoned');
    }

    /**
     * Get session statistics
     */
    getStatistics(): {
        totalSessions: number;
        activeSessions: number;
        completedSessions: number;
        abandonedSessions: number;
        recoveredSessions: number;
    } {
        const sessions = Array.from(this.sessions.values());

        return {
            totalSessions: sessions.length,
            activeSessions: sessions.filter(s => s.status === 'active').length,
            completedSessions: sessions.filter(s => s.status === 'completed').length,
            abandonedSessions: sessions.filter(s => s.status === 'abandoned').length,
            recoveredSessions: sessions.filter(s => s.status === 'recovered').length
        };
    }

    /**
     * Cleanup all sessions and timers
     */
    cleanup(): void {
        // Clear all timers
        for (const timer of this.heartbeatTimers.values()) {
            clearInterval(timer);
        }
        for (const timer of this.recoveryTimers.values()) {
            clearInterval(timer);
        }

        // Clear maps
        this.sessions.clear();
        this.heartbeatTimers.clear();
        this.recoveryTimers.clear();

        logger.info("Browser closure detection cleanup completed");
    }
}

// Export singleton instance
export const browserClosureDetection = new BrowserClosureDetection();

// Client-side utilities for browser closure detection
export const clientSideUtils = {
    /**
     * Initialize client-side browser closure detection
     */
    initializeClientDetection(sessionId: string, heartbeatEndpoint: string): void {
        if (typeof window === 'undefined') return;

        // Send heartbeat every 30 seconds
        const sendHeartbeat = async () => {
            try {
                await fetch(heartbeatEndpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ sessionId, timestamp: Date.now() })
                });
            } catch (error) {
                console.warn('Failed to send heartbeat:', error);
            }
        };

        // Start heartbeat
        const heartbeatInterval = setInterval(sendHeartbeat, 30000);

        // Handle page visibility changes
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                // Page became visible, send heartbeat
                sendHeartbeat();
            }
        };

        // Handle beforeunload event
        const handleBeforeUnload = (event: BeforeUnloadEvent) => {
            // Send final heartbeat with closure indication
            navigator.sendBeacon(heartbeatEndpoint, JSON.stringify({
                sessionId,
                timestamp: Date.now(),
                browserClosing: true
            }));
        };

        // Handle page hide event (more reliable than beforeunload)
        const handlePageHide = () => {
            navigator.sendBeacon(heartbeatEndpoint, JSON.stringify({
                sessionId,
                timestamp: Date.now(),
                browserClosing: true
            }));
        };

        // Add event listeners
        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('beforeunload', handleBeforeUnload);
        window.addEventListener('pagehide', handlePageHide);

        // Cleanup function
        const cleanup = () => {
            if (heartbeatInterval) {
                clearInterval(heartbeatInterval);
            }
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('beforeunload', handleBeforeUnload);
            window.removeEventListener('pagehide', handlePageHide);
        };

        // Store cleanup function globally for access
        (window as any).__paymentSessionCleanup = cleanup;

        // Send initial heartbeat
        sendHeartbeat();
    },

    /**
     * Cleanup client-side detection
     */
    cleanupClientDetection(): void {
        if (typeof window !== 'undefined' && (window as any).__paymentSessionCleanup) {
            (window as any).__paymentSessionCleanup();
            delete (window as any).__paymentSessionCleanup;
        }
    }
};