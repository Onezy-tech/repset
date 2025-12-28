import { prisma } from '@/db';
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

            const auth = socket.handshake.auth;
            const gymId = auth?.gymId;
            const clientType = auth?.type; // 'BRIDGE', 'ADMIN', etc.

            // Authenticate bridge connections
            if (clientType === 'BRIDGE') {
                console.log(`Bridge connected for gym: ${gymId}`);

                // Join gym-specific room for bridges
                if (gymId) {
                    socket.join(`gym-${gymId}-bridge`);
                }
            }

            // Authenticate admin connections
            if (clientType === 'ADMIN') {
                console.log(`Admin connected for gym: ${gymId}`);

                // Join gym-specific room for admins
                if (gymId) {
                    socket.join(`gym-${gymId}-admin`);
                }
            }

            // Handle hardware events from biometric bridge
            socket.on('hardware-event', async (data) => {
                try {
                    // Validate required fields according to API documentation
                    if (!data.eventId) {
                        console.error('Invalid hardware event: Missing eventId', data);
                        socket.emit('event-error', {
                            eventId: data.eventId || 'unknown',
                            errors: ['Missing or invalid "eventId" field'],
                            code: 'MISSING_REQUIRED_FIELD'
                        });
                        return;
                    }

                    if (!data.type) {
                        console.error('Invalid hardware event: Missing type', data);
                        socket.emit('event-error', {
                            eventId: data.eventId,
                            errors: ['Missing or invalid "type" field'],
                            code: 'MISSING_REQUIRED_FIELD'
                        });
                        return;
                    }

                    if (!data.timestamp) {
                        console.error('Invalid hardware event: Missing timestamp', data);
                        socket.emit('event-error', {
                            eventId: data.eventId,
                            errors: ['Missing or invalid "timestamp" field'],
                            code: 'MISSING_REQUIRED_FIELD'
                        });
                        return;
                    }

                    const { type, userId, gymId, timestamp, eventId } = data;
                    console.log(`Hardware event received: ${type} (Event ID: ${eventId}) for user ${userId} at gym ${gymId}`);

                    // Send acknowledgment
                    socket.emit('event-received', {
                        eventId: eventId,
                        receivedAt: new Date().toISOString()
                    });

                    // Handle enrollment success events
                    if (type === 'ENROLLMENT_SUCCESS' || type === 'ENROLL_FINGERPRINT_SUCCESS' || type === 'ENROLL_FACE_SUCCESS') {
                        await handleEnrollmentSuccess(data, gymId, type, timestamp);
                    }

                    // Handle attendance/punch events
                    else if (type === 'ATTENDANCE') {
                        await handleAttendance(userId, gymId, timestamp);
                    }

                    // Handle enrollment failures (log but don't update DB)
                    else if (type === 'ENROLLMENT_FAILED' || type === 'ENROLL_FINGERPRINT_FAILED' || type === 'ENROLL_FACE_FAILED') {
                        await handleEnrollmentFailure(userId, gymId, type, timestamp);
                    }

                    // Handle unauthorized access
                    else if (type === 'UNAUTHORIZED_ACCESS') {
                        await handleUnauthorizedAccess(userId, gymId, timestamp);
                    }

                    // Broadcast event to admin clients only (not back to bridge)
                    if (io) {
                        io.to(`gym-${gymId}-admin`).emit('hardware-event', data);
                    }
                } catch (error) {
                    console.error('Error handling hardware event:', error);
                    socket.emit('event-error', {
                        eventId: data?.eventId || 'unknown',
                        errors: [error instanceof Error ? error.message : 'Unknown error'],
                        code: 'INTERNAL_ERROR'
                    });
                }
            });

            // Handle cloud commands from admin panel
            socket.on('cloud-command', (data) => {
                const { gymId } = data;
                console.log(`Cloud command received for gym ${gymId}:`, data);

                // Forward command to bridge only (not to other admins)
                if (io) {
                    io.to(`gym-${gymId}-bridge`).emit('cloud-command', data);
                }
            });

            // Handle ping/heartbeat
            socket.on('ping', (data) => {
                socket.emit('pong', { timestamp: Date.now() });
            });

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

// Hardware event handlers
async function handleEnrollmentSuccess(data: any, gymId: string, type: string, timestamp?: Date) {
    try {
        const enrollmentType = type === 'ENROLL_FINGERPRINT_SUCCESS' ? 'FINGERPRINT' : 'FACE';
        const { userId, biometricId } = data;

        // Validate that we have both userId and biometricId
        if (!userId) {
            console.error('Missing userId in enrollment success event:', data);
            return;
        }

        if (!biometricId) {
            console.error('Missing biometricId in enrollment success event:', data);
            return;
        }

        // Parse biometricId as integer (it's the ID from the device)
        const parsedBiometricId = parseInt(biometricId);

        if (isNaN(parsedBiometricId)) {
            console.error('Invalid biometric ID:', biometricId);
            return;
        }

        // Find user by database userId
        let user = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!user) {
            console.error(`User not found with ID ${userId}, cannot complete enrollment`);
            // Log the event for tracking
            await prisma.securityAuditLog.create({
                data: {
                    userId: 'SYSTEM',
                    action: 'BIOMETRIC_ENROLLMENT_FAILED',
                    resource: 'USER',
                    resourceId: userId,
                    gymId: gymId,
                    result: 'DENIED',
                    reason: `${enrollmentType} enrollment failed: User ${userId} not found. Biometric ID: ${parsedBiometricId}`,
                    ipAddress: 'biometric-device',
                    userAgent: 'biometric-bridge',
                    severity: 'MEDIUM',
                    metadata: {
                        userId: userId,
                        biometricId: parsedBiometricId,
                        enrollmentType: enrollmentType,
                        timestamp: timestamp || new Date(),
                        status: 'USER_NOT_FOUND'
                    }
                }
            });
            return;
        }

        // Update user's biometricId
        user = await prisma.user.update({
            where: { id: userId },
            data: { biometricId: parsedBiometricId }
        });

        // Log successful enrollment to SecurityAuditLog
        await prisma.securityAuditLog.create({
            data: {
                userId: user.id,
                action: 'BIOMETRIC_ENROLLMENT',
                resource: 'USER',
                resourceId: user.id,
                gymId: gymId,
                result: 'ALLOWED',
                reason: `${enrollmentType} enrollment successful for ${user.name || user.email}. Biometric ID: ${parsedBiometricId}`,
                ipAddress: 'biometric-device',
                userAgent: 'biometric-bridge',
                severity: 'LOW',
                metadata: {
                    biometricId: parsedBiometricId,
                    enrollmentType: enrollmentType,
                    timestamp: timestamp || new Date()
                }
            }
        });

        console.log(`✅ Enrollment successful for user ${user.id} (${user.name}) with biometric ID ${parsedBiometricId}`);
    } catch (error) {
        console.error('Error handling enrollment success:', error);
    }
}

async function handleAttendance(userId: string, gymId: string, timestamp?: Date) {
    try {
        // userId here is the biometricId from the device
        const biometricId = parseInt(userId);

        if (isNaN(biometricId)) {
            console.error('Invalid biometric ID:', userId);
            return;
        }

        // Find user by biometricId
        const user = await prisma.user.findUnique({
            where: { biometricId: biometricId },
            select: { id: true, name: true, email: true }
        });

        if (!user) {
            console.error(`User not found for biometric ID: ${biometricId}`);
            // Log unauthorized access
            await prisma.securityAuditLog.create({
                data: {
                    userId: 'UNKNOWN',
                    action: 'BIOMETRIC_PUNCH_FAILED',
                    resource: 'ATTENDANCE',
                    resourceId: biometricId.toString(),
                    gymId: gymId,
                    result: 'DENIED',
                    reason: `Unknown biometric ID attempted access: ${biometricId}`,
                    ipAddress: 'biometric-device',
                    userAgent: 'biometric-bridge',
                    severity: 'MEDIUM',
                    metadata: {
                        biometricId: biometricId,
                        timestamp: timestamp || new Date()
                    }
                }
            });
            return;
        }

        // Check for duplicate check-in (within last 5 minutes)
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
        const recentCheckIn = await prisma.attendance.findFirst({
            where: {
                userId: user.id,
                gymId: gymId,
                checkInAt: { gte: fiveMinutesAgo }
            },
            orderBy: { checkInAt: 'desc' }
        });

        if (recentCheckIn) {
            console.log(`Duplicate check-in detected for user ${user.id}, skipping`);
            return;
        }

        // Create attendance record
        const attendance = await prisma.attendance.create({
            data: {
                userId: user.id,
                gymId: gymId,
                checkInAt: timestamp || new Date(),
                source: 'BIOMETRIC'
            }
        });

        console.log(`✅ Attendance created for user ${user.id} (${user.name})`);

        // Optionally log to SecurityAuditLog for audit trail
        await prisma.securityAuditLog.create({
            data: {
                userId: user.id,
                action: 'BIOMETRIC_PUNCH',
                resource: 'ATTENDANCE',
                resourceId: attendance.id,
                gymId: gymId,
                result: 'ALLOWED',
                reason: `Biometric check-in successful for ${user.name || user.email}`,
                ipAddress: 'biometric-device',
                userAgent: 'biometric-bridge',
                severity: 'LOW',
                metadata: {
                    biometricId: biometricId,
                    attendanceId: attendance.id,
                    checkInTime: attendance.checkInAt
                }
            }
        });
    } catch (error) {
        console.error('Error handling attendance:', error);
    }
}

async function handleEnrollmentFailure(userId: string, gymId: string, type: string, timestamp?: Date) {
    try {
        const enrollmentType = type === 'ENROLL_FINGERPRINT_FAILED' ? 'FINGERPRINT' : 'FACE';
        const biometricId = parseInt(userId);

        // Log failed enrollment attempt
        await prisma.securityAuditLog.create({
            data: {
                userId: 'SYSTEM',
                action: 'BIOMETRIC_ENROLLMENT_FAILED',
                resource: 'USER',
                resourceId: biometricId.toString(),
                gymId: gymId,
                result: 'DENIED',
                reason: `${enrollmentType} enrollment failed for biometric ID: ${biometricId}`,
                ipAddress: 'biometric-device',
                userAgent: 'biometric-bridge',
                severity: 'LOW',
                metadata: {
                    biometricId: biometricId,
                    enrollmentType: enrollmentType,
                    timestamp: timestamp || new Date(),
                    failureReason: 'Device reported enrollment failure'
                }
            }
        });

        console.log(`❌ Enrollment failure logged for biometric ID ${biometricId}`);
    } catch (error) {
        console.error('Error handling enrollment failure:', error);
    }
}

async function handleUnauthorizedAccess(userId: string, gymId: string, timestamp?: Date) {
    try {
        const biometricId = parseInt(userId);

        // Log unauthorized access attempt
        await prisma.securityAuditLog.create({
            data: {
                userId: 'UNKNOWN',
                action: 'UNAUTHORIZED_ACCESS',
                resource: 'ATTENDANCE',
                resourceId: biometricId.toString(),
                gymId: gymId,
                result: 'DENIED',
                reason: `Unauthorized biometric access attempt: ${biometricId}`,
                ipAddress: 'biometric-device',
                userAgent: 'biometric-bridge',
                severity: 'HIGH',
                metadata: {
                    biometricId: biometricId,
                    timestamp: timestamp || new Date()
                }
            }
        });

        console.log(`🚫 Unauthorized access logged for biometric ID ${biometricId}`);
    } catch (error) {
        console.error('Error handling unauthorized access:', error);
    }
}
