'use client';

import { useEffect, useState } from 'react';

interface TimeoutEvent {
    timestamp: number;
    url: string;
    duration: number;
    error: string;
}

export function TimeoutMonitor() {
    const [timeouts, setTimeouts] = useState<TimeoutEvent[]>([]);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        // Only show in development
        if (process.env.NODE_ENV !== 'development') return;

        // Listen for timeout events
        const handleTimeout = (event: CustomEvent<TimeoutEvent>) => {
            setTimeouts(prev => [event.detail, ...prev.slice(0, 9)]); // Keep last 10
        };

        window.addEventListener('timeout-error' as any, handleTimeout);

        return () => {
            window.removeEventListener('timeout-error' as any, handleTimeout);
        };
    }, []);

    // Only render in development
    if (process.env.NODE_ENV !== 'development') return null;

    return (
        <>
            {/* Toggle Button */}
            <button
                onClick={() => setIsVisible(!isVisible)}
                className="fixed bottom-4 right-4 z-50 w-12 h-12 bg-orange-600 hover:bg-orange-700 text-white rounded-full shadow-lg flex items-center justify-center transition-colors"
                title="Timeout Monitor"
            >
                <i className="ri-time-line text-lg"></i>
                {timeouts.length > 0 && (
                    <span className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                        {timeouts.length}
                    </span>
                )}
            </button>

            {/* Monitor Panel */}
            {isVisible && (
                <div className="fixed bottom-20 right-4 z-50 w-96 max-h-96 bg-gray-900 border border-gray-700 rounded-lg shadow-xl overflow-hidden">
                    <div className="p-4 bg-gray-800 border-b border-gray-700 flex items-center justify-between">
                        <h3 className="text-white font-semibold">Timeout Monitor</h3>
                        <button
                            onClick={() => setTimeouts([])}
                            className="text-gray-400 hover:text-white text-sm"
                        >
                            Clear
                        </button>
                    </div>

                    <div className="max-h-80 overflow-y-auto">
                        {timeouts.length === 0 ? (
                            <div className="p-4 text-gray-400 text-center">
                                No timeout events recorded
                            </div>
                        ) : (
                            <div className="divide-y divide-gray-700">
                                {timeouts.map((timeout, index) => (
                                    <div key={index} className="p-3">
                                        <div className="flex items-start justify-between mb-2">
                                            <span className="text-orange-400 text-sm font-medium">
                                                Timeout #{timeouts.length - index}
                                            </span>
                                            <span className="text-gray-500 text-xs">
                                                {new Date(timeout.timestamp).toLocaleTimeString()}
                                            </span>
                                        </div>

                                        <div className="text-gray-300 text-sm mb-1">
                                            <strong>URL:</strong> {timeout.url}
                                        </div>

                                        <div className="text-gray-300 text-sm mb-1">
                                            <strong>Duration:</strong> {timeout.duration}ms
                                        </div>

                                        <div className="text-red-400 text-sm">
                                            <strong>Error:</strong> {timeout.error}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}

// Utility function to report timeout events
export function reportTimeoutEvent(url: string, duration: number, error: string) {
    if (process.env.NODE_ENV !== 'development') return;

    const event = new CustomEvent('timeout-error', {
        detail: {
            timestamp: Date.now(),
            url,
            duration,
            error,
        }
    });

    window.dispatchEvent(event);
}