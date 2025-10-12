"use client"

import { ConflictResolution, FeatureDefinition, PlatformPlanFeature } from '@/types/dragDrop';
import { useCallback, useEffect, useRef, useState } from 'react';

// Real-time update event types
export interface RealTimeUpdateEvent {
    id: string;
    type: 'feature_assigned' | 'feature_removed' | 'feature_moved' | 'feature_updated' | 'bulk_operation';
    timestamp: Date;
    userId: string;
    userName: string;
    data: {
        featureId?: string;
        featureIds?: string[];
        planId?: string;
        fromPlanId?: string;
        toPlanId?: string;
        feature?: FeatureDefinition;
        planFeature?: PlatformPlanFeature;
        operation?: string;
        conflictId?: string;
    };
}

export interface ConflictEvent {
    id: string;
    type: 'concurrent_modification' | 'stale_data' | 'permission_change';
    timestamp: Date;
    conflictingUserId: string;
    conflictingUserName: string;
    currentOperation: string;
    conflictingOperation: string;
    data: any;
}

export interface UseRealTimeUpdatesReturn {
    isConnected: boolean;
    lastUpdate: Date | null;
    recentUpdates: RealTimeUpdateEvent[];
    conflictResolution: ConflictResolution | null;
    connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error';
    subscribeToUpdates: () => void;
    unsubscribeFromUpdates: () => void;
    resolveConflict: (resolution: ConflictResolution) => void;
    clearConflict: () => void;
    markUpdateAsRead: (updateId: string) => void;
    clearAllUpdates: () => void;
}

export const useRealTimeUpdates = (): UseRealTimeUpdatesReturn => {
    const [isConnected, setIsConnected] = useState(false);
    const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
    const [recentUpdates, setRecentUpdates] = useState<RealTimeUpdateEvent[]>([]);
    const [conflictResolution, setConflictResolution] = useState<ConflictResolution | null>(null);
    const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('disconnected');

    const eventSourceRef = useRef<EventSource | null>(null);
    const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const reconnectAttempts = useRef(0);
    const maxReconnectAttempts = 5;

    // Initialize Server-Sent Events connection
    const initializeConnection = useCallback(() => {
        if (eventSourceRef.current && eventSourceRef.current.readyState === EventSource.OPEN) {
            return; // Already connected
        }

        setConnectionStatus('connecting');

        try {
            // Create EventSource connection
            const eventSource = new EventSource('/api/socket?room=feature-management');
            eventSourceRef.current = eventSource;

            // Connection successful
            eventSource.onopen = () => {
                setIsConnected(true);
                setConnectionStatus('connected');
                reconnectAttempts.current = 0;
                console.log('SSE connection established');
            };

            // Handle messages
            eventSource.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);

                    switch (data.event) {
                        case 'connected':
                            console.log('Connected to real-time updates');
                            break;
                        case 'feature-update':
                            handleRealTimeUpdate(data.data);
                            break;
                        case 'feature-conflict':
                            handleConflictDetection(data.data);
                            break;
                        case 'bulk-operation-update':
                            handleRealTimeUpdate(data.data);
                            break;
                        case 'ping':
                            // Keep-alive, do nothing
                            break;
                        default:
                            console.log('Unknown SSE event:', data.event);
                    }
                } catch (error) {
                    console.error('Error parsing SSE message:', error);
                }
            };

            // Connection error
            eventSource.onerror = (error) => {
                console.error('SSE connection error:', error);
                setIsConnected(false);
                setConnectionStatus('error');
                reconnectAttempts.current++;

                // Close the connection
                eventSource.close();
                eventSourceRef.current = null;

                // Schedule reconnect if we haven't exceeded max attempts
                if (reconnectAttempts.current < maxReconnectAttempts) {
                    scheduleReconnect();
                }
            };

        } catch (error) {
            console.error('Failed to initialize SSE connection:', error);
            setConnectionStatus('error');
            scheduleReconnect();
        }
    }, []);

    // Schedule reconnection attempt
    const scheduleReconnect = useCallback(() => {
        if (reconnectTimeoutRef.current) {
            clearTimeout(reconnectTimeoutRef.current);
        }

        if (reconnectAttempts.current >= maxReconnectAttempts) {
            console.log('Max reconnection attempts reached');
            return;
        }

        const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000); // Exponential backoff, max 30s

        reconnectTimeoutRef.current = setTimeout(() => {
            if (!isConnected && reconnectAttempts.current < maxReconnectAttempts) {
                console.log(`Reconnection attempt ${reconnectAttempts.current + 1}/${maxReconnectAttempts}`);
                initializeConnection();
            }
        }, delay);
    }, [isConnected, initializeConnection]);

    // Handle incoming real-time updates
    const handleRealTimeUpdate = useCallback((update: RealTimeUpdateEvent) => {
        setLastUpdate(new Date());
        setRecentUpdates(prev => {
            const newUpdates = [update, ...prev].slice(0, 50); // Keep last 50 updates
            return newUpdates;
        });
    }, []);

    // Handle conflict detection
    const handleConflictDetection = useCallback((conflict: ConflictEvent) => {
        const conflictResolution: ConflictResolution = {
            conflictId: conflict.id,
            type: conflict.type === 'concurrent_modification' ? 'assignment' : 'update',
            resolution: 'accept', // Default resolution
            data: {
                conflict,
                timestamp: new Date(),
                requiresUserAction: true
            }
        };

        setConflictResolution(conflictResolution);
    }, []);

    // Subscribe to real-time updates
    const subscribeToUpdates = useCallback(() => {
        if (!eventSourceRef.current || eventSourceRef.current.readyState !== EventSource.OPEN) {
            initializeConnection();
            return;
        }

        console.log('Already subscribed to real-time updates');
    }, [initializeConnection]);

    // Unsubscribe from updates
    const unsubscribeFromUpdates = useCallback(() => {
        if (eventSourceRef.current) {
            eventSourceRef.current.close();
            eventSourceRef.current = null;
        }

        if (reconnectTimeoutRef.current) {
            clearTimeout(reconnectTimeoutRef.current);
            reconnectTimeoutRef.current = null;
        }

        setIsConnected(false);
        setConnectionStatus('disconnected');
        reconnectAttempts.current = 0;
    }, []);

    // Resolve conflict
    const resolveConflict = useCallback((resolution: ConflictResolution) => {
        console.log('Resolving conflict:', resolution);

        // Send resolution to server via POST
        fetch('/api/socket', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                event: 'conflict-resolved',
                data: {
                    conflictId: resolution.conflictId,
                    resolution: resolution.resolution,
                    data: resolution.data
                }
            })
        }).catch(error => {
            console.error('Failed to send conflict resolution:', error);
        });

        // Clear local conflict state
        setConflictResolution(null);
    }, []);

    // Clear current conflict
    const clearConflict = useCallback(() => {
        setConflictResolution(null);
    }, []);

    // Mark update as read
    const markUpdateAsRead = useCallback((updateId: string) => {
        setRecentUpdates(prev =>
            prev.map(update =>
                update.id === updateId
                    ? { ...update, read: true } as any
                    : update
            )
        );
    }, []);

    // Clear all updates
    const clearAllUpdates = useCallback(() => {
        setRecentUpdates([]);
        setLastUpdate(null);
    }, []);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            unsubscribeFromUpdates();
        };
    }, [unsubscribeFromUpdates]);

    // Auto-reconnect when connection is lost
    useEffect(() => {
        if (!isConnected && connectionStatus === 'error') {
            scheduleReconnect();
        }
    }, [isConnected, connectionStatus, scheduleReconnect]);

    return {
        isConnected,
        lastUpdate,
        recentUpdates,
        conflictResolution,
        connectionStatus,
        subscribeToUpdates,
        unsubscribeFromUpdates,
        resolveConflict,
        clearConflict,
        markUpdateAsRead,
        clearAllUpdates
    };
};