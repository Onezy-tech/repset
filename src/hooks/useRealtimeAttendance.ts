/**
 * React hook for real-time attendance updates
 * Handles WebSocket connections and automatic polling for attendance data
 */

import { AttendanceRealtimeEvent } from '@/lib/realtime-attendance';
import { api } from '@/trpc';
import { useCallback, useEffect, useRef, useState } from 'react';

interface UseRealtimeAttendanceOptions {
    gymId: string;
    staffId?: string;
    enablePolling?: boolean;
    pollingInterval?: number; // in milliseconds
    enableWebSocket?: boolean;
    onAttendanceUpdate?: (event: AttendanceRealtimeEvent) => void;
    onStatsUpdate?: (event: AttendanceRealtimeEvent) => void;
    onSyncRequest?: (event: AttendanceRealtimeEvent) => void;
}

interface RealtimeAttendanceState {
    isConnected: boolean;
    lastSyncTimestamp: Date | null;
    connectionError: string | null;
    isPolling: boolean;
}

export function useRealtimeAttendance(options: UseRealtimeAttendanceOptions) {
    const {
        gymId,
        staffId,
        enablePolling = true,
        pollingInterval = 30000, // 30 seconds
        enableWebSocket = true,
        onAttendanceUpdate,
        onStatsUpdate,
        onSyncRequest,
    } = options;

    const [state, setState] = useState<RealtimeAttendanceState>({
        isConnected: false,
        lastSyncTimestamp: null,
        connectionError: null,
        isPolling: false,
    });

    const eventSourceRef = useRef<EventSource | null>(null);
    const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const utils = api.useUtils();

    // WebSocket connection management
    const connectWebSocket = useCallback(() => {
        if (!enableWebSocket || !gymId) return;

        try {
            const ticketId = staffId ? `staff:${staffId}:${gymId}` : `attendance:${gymId}`;
            const userId = staffId || 'admin';

            const eventSource = new EventSource(
                `/api/realtime?ticketId=${ticketId}&userId=${userId}`
            );

            eventSource.onopen = () => {
                setState(prev => ({
                    ...prev,
                    isConnected: true,
                    connectionError: null,
                }));
            };

            eventSource.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);

                    switch (data.event) {
                        case 'ATTENDANCE_UPDATE':
                            onAttendanceUpdate?.(data);
                            // Invalidate relevant queries
                            if (utils.gym.staffAttendance) {
                                utils.gym.staffAttendance.getCurrentStatus.invalidate({ gymId });
                                utils.gym.staffAttendance.getAttendanceStats.invalidate({ gymId });
                                utils.gym.staffAttendance.getLiveStatus.invalidate({ gymId });
                            }
                            break;

                        case 'STATS_UPDATE':
                            onStatsUpdate?.(data);
                            if (utils.gym.staffAttendance) {
                                utils.gym.staffAttendance.getAttendanceStats.invalidate({ gymId });
                            }
                            break;

                        case 'SYNC_REQUEST':
                            onSyncRequest?.(data);
                            // Trigger a full sync
                            if (utils.gym.staffAttendance) {
                                utils.gym.staffAttendance.syncAttendanceUpdates.invalidate({ gymId });
                            }
                            break;

                        case 'connected':
                            setState(prev => ({
                                ...prev,
                                lastSyncTimestamp: new Date(),
                            }));
                            break;

                        case 'ping':
                            // Keep-alive ping, no action needed
                            break;
                    }
                } catch (error) {
                    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error parsing WebSocket message:', error);
                }
            };

            eventSource.onerror = (error) => {
                setState(prev => ({
                    ...prev,
                    isConnected: false,
                    connectionError: 'WebSocket connection error',
                }));

                // Attempt to reconnect after 5 seconds
                setTimeout(() => {
                    if (eventSourceRef.current === eventSource) {
                        connectWebSocket();
                    }
                }, 5000);
            };

            eventSourceRef.current = eventSource;
        } catch (error) {
            setState(prev => ({
                ...prev,
                connectionError: 'Failed to establish WebSocket connection',
            }));
        }
    }, [gymId, staffId, enableWebSocket, onAttendanceUpdate, onStatsUpdate, onSyncRequest, utils]);

    // Polling mechanism
    const startPolling = useCallback(() => {
        if (!enablePolling || pollingIntervalRef.current) return;

        setState(prev => ({ ...prev, isPolling: true }));

        const poll = async () => {
            try {
                if (utils.gym.staffAttendance) {
                    // Refetch attendance status
                    await utils.gym.staffAttendance.getCurrentStatus.invalidate({ gymId });

                    // Refetch stats if staff-specific
                    if (staffId) {
                        await utils.gym.staffAttendance.getAttendanceStats.invalidate({
                            gymId,
                            period: 'today'
                        });
                    }

                    // Refetch admin live status
                    await utils.gym.staffAttendance.getLiveStatus.invalidate({ gymId });
                }

                setState(prev => ({
                    ...prev,
                    lastSyncTimestamp: new Date(),
                }));
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Polling error:', error);
            }
        };

        // Initial poll
        poll();

        // Set up interval
        pollingIntervalRef.current = setInterval(poll, pollingInterval);
    }, [gymId, staffId, enablePolling, pollingInterval, utils]);

    const stopPolling = useCallback(() => {
        if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
            setState(prev => ({ ...prev, isPolling: false }));
        }
    }, []);

    // Manual sync function
    const triggerSync = useCallback(async () => {
        try {
            if (utils.gym.staffAttendance) {
                await utils.gym.staffAttendance.syncAttendanceUpdates.invalidate({
                    gymId,
                    lastSyncTimestamp: state.lastSyncTimestamp || undefined,
                });
            }

            setState(prev => ({
                ...prev,
                lastSyncTimestamp: new Date(),
            }));
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Manual sync error:', error);
        }
    }, [gymId, state.lastSyncTimestamp, utils]);

    // Disconnect function
    const disconnect = useCallback(() => {
        if (eventSourceRef.current) {
            eventSourceRef.current.close();
            eventSourceRef.current = null;
        }
        stopPolling();
        setState(prev => ({
            ...prev,
            isConnected: false,
        }));
    }, [stopPolling]);

    // Initialize connections
    useEffect(() => {
        if (!gymId) return;

        connectWebSocket();
        startPolling();

        return () => {
            disconnect();
        };
    }, [gymId, connectWebSocket, startPolling, disconnect]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            disconnect();
        };
    }, [disconnect]);

    return {
        ...state,
        triggerSync,
        disconnect,
        reconnect: connectWebSocket,
    };
}

/**
 * Hook specifically for staff attendance panel
 */
export function useStaffRealtimeAttendance(gymId: string, staffId?: string) {
    return useRealtimeAttendance({
        gymId,
        staffId,
        enablePolling: true,
        pollingInterval: 30000,
        enableWebSocket: true,
        onAttendanceUpdate: (event) => {
            // Handle staff-specific attendance updates
            },
        onStatsUpdate: (event) => {
            // Handle stats updates
            },
    });
}

/**
 * Hook specifically for admin dashboard
 */
export function useAdminRealtimeAttendance(gymId: string) {
    return useRealtimeAttendance({
        gymId,
        enablePolling: true,
        pollingInterval: 30000,
        enableWebSocket: true,
        onAttendanceUpdate: (event) => {
            // Handle admin dashboard updates
            },
        onSyncRequest: (event) => {
            // Handle sync requests
            },
    });
}
