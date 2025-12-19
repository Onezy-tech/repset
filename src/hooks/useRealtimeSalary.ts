/**
 * React hook for real-time salary updates
 * Handles WebSocket connections and automatic polling for salary data
 */

import { SalaryRealtimeEvent } from '@/lib/realtime-salary';
import { api } from '@/trpc';
import { useCallback, useEffect, useRef, useState } from 'react';

interface UseRealtimeSalaryOptions {
    gymId: string;
    staffId?: string;
    enablePolling?: boolean;
    pollingInterval?: number; // in milliseconds
    enableWebSocket?: boolean;
    onSalaryUpdate?: (event: SalaryRealtimeEvent) => void;
    onPayrollStatusUpdate?: (event: SalaryRealtimeEvent) => void;
    onBenefitsUpdate?: (event: SalaryRealtimeEvent) => void;
    onSyncRequest?: (event: SalaryRealtimeEvent) => void;
}

interface RealtimeSalaryState {
    isConnected: boolean;
    lastSyncTimestamp: Date | null;
    connectionError: string | null;
    isPolling: boolean;
}

export function useRealtimeSalary(options: UseRealtimeSalaryOptions) {
    const {
        gymId,
        staffId,
        enablePolling = true,
        pollingInterval = 30000, // 30 seconds
        enableWebSocket = true,
        onSalaryUpdate,
        onPayrollStatusUpdate,
        onBenefitsUpdate,
        onSyncRequest,
    } = options;

    const [state, setState] = useState<RealtimeSalaryState>({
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
            const ticketId = staffId ? `staff-salary:${staffId}:${gymId}` : `salary:${gymId}`;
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
                        case 'SALARY_UPDATE':
                            onSalaryUpdate?.(data);
                            // Invalidate relevant queries
                            if (utils.gym.staffSalary) {
                                utils.gym.staffSalary.getSalaryOverview.invalidate({ gymId });
                                utils.gym.staffSalary.getSalaryStats.invalidate({ gymId });
                            }
                            break;

                        case 'PAYROLL_STATUS_UPDATE':
                            onPayrollStatusUpdate?.(data);
                            if (utils.gym.staffSalary) {
                                utils.gym.staffSalary.getPayrollHistory.invalidate({ gymId });
                                utils.gym.staffSalary.getSalaryOverview.invalidate({ gymId });
                            }
                            break;

                        case 'BENEFITS_UPDATE':
                            onBenefitsUpdate?.(data);
                            if (utils.gym.staffSalary) {
                                utils.gym.staffSalary.getBenefits.invalidate({ gymId });
                            }
                            break;

                        case 'SALARY_SYNC_REQUEST':
                            onSyncRequest?.(data);
                            // Trigger a full sync
                            if (utils.gym.staffSalary) {
                                utils.gym.staffSalary.getSalaryUpdates.invalidate({ gymId });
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
    }, [gymId, staffId, enableWebSocket, onSalaryUpdate, onPayrollStatusUpdate, onBenefitsUpdate, onSyncRequest, utils]);

    // Polling mechanism
    const startPolling = useCallback(() => {
        if (!enablePolling || pollingIntervalRef.current) return;

        setState(prev => ({ ...prev, isPolling: true }));

        const poll = async () => {
            try {
                if (utils.gym.staffSalary) {
                    // Refetch salary overview
                    await utils.gym.staffSalary.getSalaryOverview.invalidate({ gymId });

                    // Refetch payroll history
                    await utils.gym.staffSalary.getPayrollHistory.invalidate({ gymId });

                    // Refetch benefits if staff-specific
                    if (staffId) {
                        await utils.gym.staffSalary.getBenefits.invalidate({ gymId });
                    }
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
            if (utils.gym.staffSalary) {
                await utils.gym.staffSalary.getSalaryUpdates.invalidate({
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
    }, [gymId, staffId, state.lastSyncTimestamp, utils]);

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

        // Only start polling if WebSocket is not connected
        if (!state.isConnected) {
            startPolling();
        }

        return () => {
            disconnect();
        };
    }, [gymId, connectWebSocket, startPolling, disconnect, state.isConnected]);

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
 * Hook specifically for staff salary panel
 */
export function useStaffRealtimeSalary(gymId: string, staffId?: string) {
    return useRealtimeSalary({
        gymId,
        staffId,
        enablePolling: true,
        pollingInterval: 30000,
        enableWebSocket: true,
        onSalaryUpdate: (event) => {
            // Handle staff-specific salary updates
            },
        onPayrollStatusUpdate: (event) => {
            // Handle payroll status updates
            },
        onBenefitsUpdate: (event) => {
            // Handle benefits updates
            },
    });
}

/**
 * Hook specifically for admin dashboard
 */
export function useAdminRealtimeSalary(gymId: string) {
    return useRealtimeSalary({
        gymId,
        enablePolling: true,
        pollingInterval: 30000,
        enableWebSocket: true,
        onSalaryUpdate: (event) => {
            // Handle admin dashboard updates
            },
        onPayrollStatusUpdate: (event) => {
            // Handle payroll status updates
            },
        onSyncRequest: (event) => {
            // Handle sync requests
            },
    });
}
