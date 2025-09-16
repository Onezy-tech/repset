import { vi } from 'vitest';

export interface NetworkDelayOptions {
    delay: number;
    shouldTimeout?: boolean;
    timeoutAfter?: number;
    shouldFail?: boolean;
    failureRate?: number;
}

export interface MockFetchOptions extends NetworkDelayOptions {
    response?: any;
    status?: number;
    headers?: Record<string, string>;
}

/**
 * Create a mock fetch function with configurable network delays and failures
 */
export function createMockFetch(options: MockFetchOptions = { delay: 0 }) {
    return vi.fn(async (url: string, init?: RequestInit) => {
        const {
            delay = 0,
            shouldTimeout = false,
            timeoutAfter = 5000,
            shouldFail = false,
            failureRate = 0,
            response = { success: true },
            status = 200,
            headers = { 'Content-Type': 'application/json' },
        } = options;

        // Simulate random failures based on failure rate
        if (shouldFail || (failureRate > 0 && Math.random() < failureRate)) {
            throw new Error('Network request failed');
        }

        // Create a promise that resolves after the specified delay
        const delayPromise = new Promise<Response>((resolve) => {
            setTimeout(() => {
                resolve(new Response(JSON.stringify(response), {
                    status,
                    headers: new Headers(headers),
                }));
            }, delay);
        });

        // If timeout is enabled, create a timeout promise
        if (shouldTimeout) {
            const timeoutPromise = new Promise<never>((_, reject) => {
                setTimeout(() => {
                    const error = new Error('Request timeout');
                    error.name = 'TimeoutError';
                    reject(error);
                }, timeoutAfter);
            });

            return Promise.race([delayPromise, timeoutPromise]);
        }

        return delayPromise;
    });
}

/**
 * Create a mock AbortController for testing timeout scenarios
 */
export function createMockAbortController() {
    const controller = {
        signal: {
            aborted: false,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            dispatchEvent: vi.fn(),
            onabort: null,
            reason: undefined,
            throwIfAborted: vi.fn(),
        },
        abort: vi.fn(() => {
            controller.signal.aborted = true;
            if (controller.signal.onabort && typeof controller.signal.onabort === 'function') {
                (controller.signal.onabort as (event: Event) => void)(new Event('abort'));
            }
        }),
    };

    return controller;
}

/**
 * Simulate network conditions for testing
 */
export class NetworkSimulator {
    private originalFetch: typeof fetch;
    private mockFetch: ReturnType<typeof createMockFetch>;

    constructor(options: MockFetchOptions = { delay: 0 }) {
        this.originalFetch = global.fetch;
        this.mockFetch = createMockFetch(options);
    }

    /**
     * Start network simulation
     */
    start(): void {
        global.fetch = this.mockFetch as any;
    }

    /**
     * Stop network simulation and restore original fetch
     */
    stop(): void {
        global.fetch = this.originalFetch;
    }

    /**
     * Update simulation options
     */
    updateOptions(options: MockFetchOptions): void {
        this.mockFetch = createMockFetch(options);
        if (global.fetch === this.mockFetch) {
            global.fetch = this.mockFetch as any;
        }
    }

    /**
     * Get mock fetch call history
     */
    getCallHistory(): any[] {
        return this.mockFetch.mock.calls;
    }

    /**
     * Clear call history
     */
    clearHistory(): void {
        this.mockFetch.mockClear();
    }

    /**
     * Simulate slow network (2G)
     */
    simulateSlow2G(): void {
        this.updateOptions({ delay: 3000, failureRate: 0.1 });
    }

    /**
     * Simulate slow 3G network
     */
    simulateSlow3G(): void {
        this.updateOptions({ delay: 1500, failureRate: 0.05 });
    }

    /**
     * Simulate fast 3G network
     */
    simulateFast3G(): void {
        this.updateOptions({ delay: 500, failureRate: 0.02 });
    }

    /**
     * Simulate 4G network
     */
    simulate4G(): void {
        this.updateOptions({ delay: 100, failureRate: 0.01 });
    }

    /**
     * Simulate offline condition
     */
    simulateOffline(): void {
        this.updateOptions({ shouldFail: true, delay: 0 });
    }

    /**
     * Simulate timeout condition
     */
    simulateTimeout(timeoutAfter: number = 5000): void {
        this.updateOptions({
            delay: timeoutAfter + 1000,
            shouldTimeout: true,
            timeoutAfter
        });
    }
}

/**
 * Create a promise that resolves after a specified delay
 */
export function delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Create a promise that rejects with a timeout error after a specified delay
 */
export function timeoutAfter(ms: number, message: string = 'Operation timed out'): Promise<never> {
    return new Promise((_, reject) => {
        setTimeout(() => {
            const error = new Error(message);
            error.name = 'TimeoutError';
            reject(error);
        }, ms);
    });
}

/**
 * Race a promise against a timeout
 */
export function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
    return Promise.race([
        promise,
        timeoutAfter(timeoutMs, `Operation timed out after ${timeoutMs}ms`),
    ]);
}