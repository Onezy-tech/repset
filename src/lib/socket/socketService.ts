import { Server as HTTPServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';

// Global socket server instance
const io: SocketIOServer | null = null;

export interface FeatureUpdateEvent {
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

class SocketService {
    private static instance: SocketService;
    private io: SocketIOServer | null = null;

    private constructor() { }

    public static getInstance(): SocketService {
        if (!SocketService.instance) {
            SocketService.instance = new SocketService();
        }
        return SocketService.instance;
    }

    public initialize(httpServer: HTTPServer): SocketIOServer {
        if (this.io) {
            return this.io;
        }

        this.io = new SocketIOServer(httpServer, {
            path: '/api/socket',
            cors: {
                origin: process.env.NEXTAUTH_URL || 'http://localhost:3000',
                methods: ['GET', 'POST'],
                credentials: true,
            },
            transports: ['websocket', 'polling'],
        });

        this.setupEventHandlers();
        return this.io;
    }

    private setupEventHandlers(): void {
        if (!this.io) return;

        this.io.on('connection', (socket) => {
            console.log('Client connected:', socket.id);

            // Handle joining feature management room
            socket.on('join-feature-management', () => {
                socket.join('feature-management');
                console.log(`Socket ${socket.id} joined feature-management room`);

                // Send confirmation
                socket.emit('joined-room', { room: 'feature-management' });
            });

            // Handle leaving feature management room
            socket.on('leave-feature-management', () => {
                socket.leave('feature-management');
                console.log(`Socket ${socket.id} left feature-management room`);
            });

            // Handle conflict resolution
            socket.on('resolve-conflict', (data) => {
                console.log('Conflict resolution received:', data);

                // Broadcast conflict resolution to all clients in the room
                socket.to('feature-management').emit('conflict-resolved', {
                    conflictId: data.conflictId,
                    resolution: data.resolution,
                    resolvedBy: socket.id,
                    timestamp: new Date(),
                });
            });

            // Handle feature operations
            socket.on('feature-operation', (data) => {
                console.log('Feature operation:', data);

                // Broadcast the operation to all other clients in the room
                this.broadcastFeatureUpdate({
                    id: `update_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
                    type: data.type,
                    timestamp: new Date(),
                    userId: data.userId || 'unknown',
                    userName: data.userName || 'Unknown User',
                    data: data.data,
                });
            });

            // Handle disconnection
            socket.on('disconnect', (reason) => {
                console.log('Client disconnected:', socket.id, 'Reason:', reason);
            });
        });
    }

    public getServer(): SocketIOServer | null {
        return this.io;
    }

    public broadcastFeatureUpdate(update: FeatureUpdateEvent): void {
        // Use SSE API to broadcast
        fetch('/api/socket', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                event: 'feature-update',
                data: update,
                room: 'feature-management'
            })
        }).then(response => {
            if (response.ok) {
                console.log('Broadcasted feature update:', update.type);
            } else {
                console.error('Failed to broadcast feature update');
            }
        }).catch(error => {
            console.error('Error broadcasting feature update:', error);
        });
    }

    public broadcastConflictDetection(conflict: ConflictEvent): void {
        fetch('/api/socket', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                event: 'feature-conflict',
                data: conflict,
                room: 'feature-management'
            })
        }).then(response => {
            if (response.ok) {
                console.log('Broadcasted conflict detection:', conflict.type);
            } else {
                console.error('Failed to broadcast conflict detection');
            }
        }).catch(error => {
            console.error('Error broadcasting conflict detection:', error);
        });
    }

    public broadcastBulkOperation(operation: any): void {
        fetch('/api/socket', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                event: 'bulk-operation-update',
                data: operation,
                room: 'feature-management'
            })
        }).then(response => {
            if (response.ok) {
                console.log('Broadcasted bulk operation:', operation.type);
            } else {
                console.error('Failed to broadcast bulk operation');
            }
        }).catch(error => {
            console.error('Error broadcasting bulk operation:', error);
        });
    }

    public isInitialized(): boolean {
        return this.io !== null;
    }
}

export const socketService = SocketService.getInstance();