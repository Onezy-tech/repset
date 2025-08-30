import { NextRequest } from 'next/server';

// Simple in-memory store for real-time connections
// In production, you'd use Redis or similar
const connections = new Map<string, ReadableStreamDefaultController>();
const ticketSubscribers = new Map<string, Set<string>>();

// Helper function to broadcast message to all subscribers of a ticket
export function broadcastToTicket(ticketId: string, event: string, data: any) {
  const subscribers = ticketSubscribers.get(ticketId);
  if (!subscribers) return;

  const message = JSON.stringify({ event, data });
  
  for (const connectionId of subscribers) {
    const controller = connections.get(connectionId);
    if (controller) {
      try {
        controller.enqueue(`data: ${message}\n\n`);
      } catch (error) {
        // Connection closed, clean up
        connections.delete(connectionId);
        subscribers.delete(connectionId);
      }
    }
  }
}

// Server-Sent Events endpoint for real-time updates
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const ticketId = url.searchParams.get('ticketId');
  const userId = url.searchParams.get('userId');
  
  if (!ticketId || !userId) {
    return new Response('Missing ticketId or userId', { status: 400 });
  }

  const connectionId = `${userId}-${ticketId}-${Date.now()}`;
  
  const stream = new ReadableStream({
    start(controller) {
      // Store connection
      connections.set(connectionId, controller);
      
      // Add to ticket subscribers
      if (!ticketSubscribers.has(ticketId)) {
        ticketSubscribers.set(ticketId, new Set());
      }
      ticketSubscribers.get(ticketId)!.add(connectionId);
      
      // Send initial connection message
      controller.enqueue(`data: ${JSON.stringify({ 
        event: 'connected', 
        data: { connectionId, ticketId, userId } 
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
        }
      }, 30000);
      
      // Clean up on close
      const cleanup = () => {
        clearInterval(keepAlive);
        connections.delete(connectionId);
        const subscribers = ticketSubscribers.get(ticketId);
        if (subscribers) {
          subscribers.delete(connectionId);
          if (subscribers.size === 0) {
            ticketSubscribers.delete(ticketId);
          }
        }
      };
      
      // Handle connection close
      req.signal?.addEventListener('abort', cleanup);
    },
    
    cancel() {
      // Clean up when stream is cancelled
      connections.delete(connectionId);
      const subscribers = ticketSubscribers.get(ticketId);
      if (subscribers) {
        subscribers.delete(connectionId);
        if (subscribers.size === 0) {
          ticketSubscribers.delete(ticketId);
        }
      }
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

// Handle manual broadcast events
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { ticketId, event, data } = body;
    
    if (!ticketId || !event) {
      return new Response('Missing ticketId or event', { status: 400 });
    }
    
    broadcastToTicket(ticketId, event, data);
    
    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response('Invalid JSON', { status: 400 });
  }
}
