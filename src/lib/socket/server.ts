import { createServer } from 'http';
import next from 'next';
import { Server as SocketIOServer } from 'socket.io';
import { parse } from 'url';

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = parseInt(process.env.PORT || '3000', 10);

// Global socket server instance
let io: SocketIOServer | null = null;

export function initializeSocketServer() {
    if (io) return io;

    const app = next({ dev, hostname, port });
    const handle = app.getRequestHandler();

    app.prepare().then(() => {
        const server = createServer(async (req, res) => {
            try {
                const parsedUrl = parse(req.url!, true);
                await handle(req, res, parsedUrl);
            } catch (err) {
                console.error('Error occurred handling', req.url, err);
                res.statusCode = 500;
                res.end('internal server error');
            }
        });

        io = new SocketIOServer(server, {
            path: '/api/socket',
            cors: {
                origin: process.env.NEXTAUTH_URL || 'http://localhost:3000',
                methods: ['GET', 'POST'],
                credentials: true,
            },
            transports: ['websocket', 'polling'],
        });

        // Socket.IO event handlers
        io.on('connection', (socket) => {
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
                socket.to('feature-management').emit('feature-update', {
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

        server.listen(port, () => {
            console.log(`> Ready on http://${hostname}:${port}`);
            console.log('> Socket.IO server initialized');
        });
    });

    return io;
}

export function getSocketServer(): SocketIOServer | null {
    return io;
}

// Broadcast feature update to all connected clients
export function broadcastFeatureUpdate(update: any) {
    if (io) {
        io.to('feature-management').emit('feature-update', update);
    }
}

// Broadcast conflict detection to all connected clients
export function broadcastConflictDetection(conflict: any) {
    if (io) {
        io.to('feature-management').emit('feature-conflict', conflict);
    }
}