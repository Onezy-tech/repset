import { NextRequest } from 'next/server';

// Store active SSE connections
const connections = new Map<string, ReadableStreamDefaultController>();

// Handle GET requests (Server-Sent Events)
export async function GET(req: NextRequest) {
    const url = new URL(req.url);
    const room = url.searchParams.get('room') || 'feature-management';
    const connectionId = `${room}-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

    const stream = new ReadableStream({
        start(controller) {
            // Store connection
            connections.set(connectionId, controller);

            // Send initial connection message
            controller.enqueue(`data: ${JSON.stringify({
                event: 'connected',
                data: { connectionId, room }
            })}\n\n`);

            // Send keep-alive every 30 seconds
            const keepAlive = setInterval(() => {
                try {
                    controller.enqueue(`data: ${JSON.stringify({
                        event: 'ping',
                        data: { timestamp: new Date().toISOString() }
                    })}\n\n`);
                } catch (error) {
                    clearInterval(keepAlive);
                    connections.delete(connectionId);
                }
            }, 30000);

            // Clean up on close
            const cleanup = () => {
                clearInterval(keepAlive);
                connections.delete(connectionId);
            };

            // Handle connection close
            req.signal?.addEventListener('abort', cleanup);
        },

        cancel() {
            // Clean up when stream is cancelled
            connections.delete(connectionId);
        }
    });

    return new Response(stream, {
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': 'Cache-Control',
        },
    });
}

// Handle POST requests (for broadcasting events)
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { event, data, room = 'feature-management' } = body;

        if (!event) {
            return new Response('Missing event type', { status: 400 });
        }

        // Broadcast to all connections in the room
        const message = `data: ${JSON.stringify({ event, data, timestamp: new Date() })}\n\n`;

        let notified = 0;
        for (const [connectionId, controller] of connections.entries()) {
            if (connectionId.startsWith(room)) {
                try {
                    controller.enqueue(message);
                    notified++;
                } catch (error) {
                    // Connection is closed, remove it
                    connections.delete(connectionId);
                }
            }
        }

        return new Response(JSON.stringify({ success: true, connectionsNotified: notified }), {
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (error) {
        return new Response('Invalid JSON', { status: 400 });
    }
}

// Broadcast feature update to all connected clients
export function broadcastFeatureUpdate(update: any) {
    const message = `data: ${JSON.stringify({
        event: 'feature-update',
        data: update,
        timestamp: new Date()
    })}\n\n`;

    for (const [connectionId, controller] of connections.entries()) {
        if (connectionId.startsWith('feature-management')) {
            try {
                controller.enqueue(message);
            } catch (error) {
                connections.delete(connectionId);
            }
        }
    }
}

// Broadcast conflict detection to all connected clients
export function broadcastConflictDetection(conflict: any) {
    const message = `data: ${JSON.stringify({
        event: 'feature-conflict',
        data: conflict,
        timestamp: new Date()
    })}\n\n`;

    for (const [connectionId, controller] of connections.entries()) {
        if (connectionId.startsWith('feature-management')) {
            try {
                controller.enqueue(message);
            } catch (error) {
                connections.delete(connectionId);
            }
        }
    }
}
