"use client";

import { clearTimeoutEvents, exportTimeoutData, getRecentTimeoutEvents, getTimeoutAnalytics, type TimeoutAnalytics, type TimeoutEvent } from '@/lib/errors/timeout-monitor';
import { useEffect, useState } from 'react';

/**
 * Development component for displaying timeout analytics
 * Only rendered in development mode
 */
export function TimeoutAnalytics() {
    const [analytics, setAnalytics] = useState<TimeoutAnalytics | null>(null);
    const [recentEvents, setRecentEvents] = useState<TimeoutEvent[]>([]);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        if (process.env.NODE_ENV !== 'development') return;

        const updateData = () => {
            setAnalytics(getTimeoutAnalytics());
            setRecentEvents(getRecentTimeoutEvents(10));
        };

        updateData();
        const interval = setInterval(updateData, 5000); // Update every 5 seconds

        return () => clearInterval(interval);
    }, []);

    if (process.env.NODE_ENV !== 'development' || !analytics) {
        return null;
    }

    const handleExport = () => {
        const data = exportTimeoutData();
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `timeout-analytics-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleClear = () => {
        clearTimeoutEvents();
        setAnalytics(getTimeoutAnalytics());
        setRecentEvents([]);
    };

    return (
        <div className="fixed bottom-4 right-4 z-50">
            {/* Toggle Button */}
            <button
                onClick={() => setIsVisible(!isVisible)}
                className="bg-orange-500 hover:bg-orange-600 text-white px-3 py-2 rounded-lg shadow-lg text-sm font-medium"
                title="Timeout Analytics"
            >
                🕐 {analytics.totalTimeouts > 0 && <span className="ml-1">({analytics.totalTimeouts})</span>}
            </button>

            {/* Analytics Panel */}
            {isVisible && (
                <div className="absolute bottom-12 right-0 bg-white border border-gray-300 rounded-lg shadow-xl p-4 w-96 max-h-96 overflow-y-auto">
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="font-semibold text-gray-800">Timeout Analytics</h3>
                        <div className="flex gap-2">
                            <button
                                onClick={handleExport}
                                className="text-xs bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded"
                                title="Export Data"
                            >
                                Export
                            </button>
                            <button
                                onClick={handleClear}
                                className="text-xs bg-red-500 hover:bg-red-600 text-white px-2 py-1 rounded"
                                title="Clear Data"
                            >
                                Clear
                            </button>
                            <button
                                onClick={() => setIsVisible(false)}
                                className="text-xs bg-gray-500 hover:bg-gray-600 text-white px-2 py-1 rounded"
                            >
                                ×
                            </button>
                        </div>
                    </div>

                    {/* Summary Stats */}
                    <div className="grid grid-cols-2 gap-2 mb-4 text-sm">
                        <div className="bg-red-50 p-2 rounded">
                            <div className="font-medium text-red-700">Total Timeouts</div>
                            <div className="text-red-900">{analytics.totalTimeouts}</div>
                        </div>
                        <div className="bg-blue-50 p-2 rounded">
                            <div className="font-medium text-blue-700">Avg Duration</div>
                            <div className="text-blue-900">{Math.round(analytics.averageDuration)}ms</div>
                        </div>
                        <div className="bg-green-50 p-2 rounded">
                            <div className="font-medium text-green-700">Retry Success</div>
                            <div className="text-green-900">{Math.round(analytics.retrySuccessRate * 100)}%</div>
                        </div>
                        <div className="bg-purple-50 p-2 rounded">
                            <div className="font-medium text-purple-700">Operations</div>
                            <div className="text-purple-900">{Object.keys(analytics.timeoutsByOperation).length}</div>
                        </div>
                    </div>

                    {/* Slowest Operations */}
                    {analytics.slowestOperations.length > 0 && (
                        <div className="mb-4">
                            <h4 className="font-medium text-gray-700 mb-2">Slowest Operations</h4>
                            <div className="space-y-1 text-xs">
                                {analytics.slowestOperations.slice(0, 5).map((op, index) => (
                                    <div key={index} className="flex justify-between bg-gray-50 p-1 rounded">
                                        <span className="truncate">{op.operation}</span>
                                        <span className="text-gray-600">{Math.round(op.avgDuration)}ms ({op.count})</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Recent Events */}
                    {recentEvents.length > 0 && (
                        <div>
                            <h4 className="font-medium text-gray-700 mb-2">Recent Events</h4>
                            <div className="space-y-1 text-xs max-h-32 overflow-y-auto">
                                {recentEvents.map((event, index) => (
                                    <div key={index} className="bg-gray-50 p-2 rounded">
                                        <div className="flex justify-between">
                                            <span className="font-medium truncate">{event.operation}</span>
                                            <span className={event.successful ? 'text-green-600' : 'text-red-600'}>
                                                {event.successful ? '✓' : '✗'} {Math.round(event.duration)}ms
                                            </span>
                                        </div>
                                        <div className="text-gray-500 text-xs">
                                            {event.timestamp.toLocaleTimeString()}
                                            {event.retryAttempt > 0 && ` (retry ${event.retryAttempt})`}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {analytics.totalTimeouts === 0 && (
                        <div className="text-center text-gray-500 py-4">
                            No timeout events recorded
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}