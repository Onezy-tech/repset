/**
 * Timeout monitoring and reporting system for tRPC operations
 */

export interface TimeoutEvent {
    operation: string;
    url: string;
    duration: number;
    timestamp: Date;
    retryAttempt: number;
    successful: boolean;
    timeout: number;
    userAgent?: string;
    sessionId?: string;
}

export interface TimeoutAnalytics {
    totalTimeouts: number;
    timeoutsByOperation: Record<string, number>;
    averageDuration: number;
    slowestOperations: Array<{ operation: string; avgDuration: number; count: number }>;
    retrySuccessRate: number;
}

class TimeoutMonitor {
    private events: TimeoutEvent[] = [];
    private maxEvents = 1000; // Keep last 1000 events in memory
    private sessionId: string;

    constructor() {
        this.sessionId = this.generateSessionId();

        // Clear old events periodically to prevent memory leaks
        if (typeof window !== 'undefined') {
            setInterval(() => this.cleanupOldEvents(), 5 * 60 * 1000); // Every 5 minutes
        }
    }

    /**
     * Report a timeout event
     */
    reportTimeout(
        url: string,
        duration: number,
        errorMessage: string,
        operation: string = 'unknown',
        retryAttempt: number = 0,
        timeout: number = 10000
    ): void {
        const event: TimeoutEvent = {
            operation,
            url,
            duration,
            timestamp: new Date(),
            retryAttempt,
            successful: false,
            timeout,
            userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
            sessionId: this.sessionId,
        };

        this.events.push(event);

        // Keep only the most recent events
        if (this.events.length > this.maxEvents) {
            this.events = this.events.slice(-this.maxEvents);
        }

        // Log in development
        if (process.env.NODE_ENV === 'development') {
            console.group(`🕐 Timeout Event - ${operation}`);
            console.log('Duration:', `${duration}ms`);
            console.log('Timeout:', `${timeout}ms`);
            console.log('Retry Attempt:', retryAttempt);
            console.log('URL:', url);
            console.log('Error:', errorMessage);
            console.groupEnd();
        }

        // Store in localStorage for persistence across sessions (development only)
        if (process.env.NODE_ENV === 'development' && typeof window !== 'undefined') {
            try {
                const stored = localStorage.getItem('timeout-events') || '[]';
                const storedEvents = JSON.parse(stored);
                storedEvents.push(event);

                // Keep only last 100 events in localStorage
                const recentEvents = storedEvents.slice(-100);
                localStorage.setItem('timeout-events', JSON.stringify(recentEvents));
            } catch (error) {
                console.warn('Failed to store timeout event:', error);
            }
        }
    }

    /**
     * Report a successful retry after timeout
     */
    reportRetrySuccess(
        url: string,
        duration: number,
        operation: string,
        retryAttempt: number,
        timeout: number
    ): void {
        const event: TimeoutEvent = {
            operation,
            url,
            duration,
            timestamp: new Date(),
            retryAttempt,
            successful: true,
            timeout,
            userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
            sessionId: this.sessionId,
        };

        this.events.push(event);

        if (process.env.NODE_ENV === 'development') {
            console.log(`✅ Retry Success - ${operation} (attempt ${retryAttempt}, ${duration}ms)`);
        }
    }

    /**
     * Get timeout analytics for the current session
     */
    getAnalytics(): TimeoutAnalytics {
        const timeoutEvents = this.events.filter(e => !e.successful);
        const retryEvents = this.events.filter(e => e.successful && e.retryAttempt > 0);

        const timeoutsByOperation: Record<string, number> = {};
        const durationsByOperation: Record<string, number[]> = {};

        timeoutEvents.forEach(event => {
            timeoutsByOperation[event.operation] = (timeoutsByOperation[event.operation] || 0) + 1;
            if (!durationsByOperation[event.operation]) {
                durationsByOperation[event.operation] = [];
            }
            durationsByOperation[event.operation]!.push(event.duration);
        });

        const slowestOperations = Object.entries(durationsByOperation)
            .map(([operation, durations]) => ({
                operation,
                avgDuration: durations.reduce((a, b) => a + b, 0) / durations.length,
                count: durations.length,
            }))
            .sort((a, b) => b.avgDuration - a.avgDuration)
            .slice(0, 10);

        const totalRetryAttempts = this.events.filter(e => e.retryAttempt > 0).length;
        const successfulRetries = retryEvents.length;
        const retrySuccessRate = totalRetryAttempts > 0 ? successfulRetries / totalRetryAttempts : 0;

        return {
            totalTimeouts: timeoutEvents.length,
            timeoutsByOperation,
            averageDuration: timeoutEvents.length > 0
                ? timeoutEvents.reduce((sum, e) => sum + e.duration, 0) / timeoutEvents.length
                : 0,
            slowestOperations,
            retrySuccessRate,
        };
    }

    /**
     * Get recent timeout events
     */
    getRecentEvents(limit: number = 50): TimeoutEvent[] {
        return this.events.slice(-limit);
    }

    /**
     * Clear all timeout events
     */
    clearEvents(): void {
        this.events = [];
        if (typeof window !== 'undefined') {
            localStorage.removeItem('timeout-events');
        }
    }

    /**
     * Generate a unique session ID
     */
    private generateSessionId(): string {
        return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Clean up old events to prevent memory leaks
     */
    private cleanupOldEvents(): void {
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
        this.events = this.events.filter(event => event.timestamp > oneHourAgo);
    }

    /**
     * Export analytics data for debugging
     */
    exportData(): string {
        const analytics = this.getAnalytics();
        const recentEvents = this.getRecentEvents(20);

        return JSON.stringify({
            analytics,
            recentEvents,
            sessionId: this.sessionId,
            exportedAt: new Date().toISOString(),
        }, null, 2);
    }
}

// Singleton instance
const timeoutMonitor = new TimeoutMonitor();

// Export functions for use in tRPC provider
export const reportTimeoutEvent = (
    url: string,
    duration: number,
    errorMessage: string,
    operation?: string,
    retryAttempt?: number,
    timeout?: number
) => timeoutMonitor.reportTimeout(url, duration, errorMessage, operation, retryAttempt, timeout);

export const reportRetrySuccess = (
    url: string,
    duration: number,
    operation: string,
    retryAttempt: number,
    timeout: number
) => timeoutMonitor.reportRetrySuccess(url, duration, operation, retryAttempt, timeout);

export const getTimeoutAnalytics = () => timeoutMonitor.getAnalytics();
export const getRecentTimeoutEvents = (limit?: number) => timeoutMonitor.getRecentEvents(limit);
export const clearTimeoutEvents = () => timeoutMonitor.clearEvents();
export const exportTimeoutData = () => timeoutMonitor.exportData();

// Development-only global access
if (process.env.NODE_ENV === 'development' && typeof window !== 'undefined') {
    (window as any).__timeoutMonitor = {
        getAnalytics: getTimeoutAnalytics,
        getRecentEvents: getRecentTimeoutEvents,
        clearEvents: clearTimeoutEvents,
        exportData: exportTimeoutData,
    };
}