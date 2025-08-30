import { NextRequest } from 'next/server';
import { addConnection, removeConnection, broadcastToTicket } from '@/lib/realtime';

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
      addConnection(connectionId, ticketId, controller);
      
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
        removeConnection(connectionId, ticketId);
      };
      
      // Handle connection close
      req.signal?.addEventListener('abort', cleanup);
    },
    
    cancel() {
      // Clean up when stream is cancelled
      removeConnection(connectionId, ticketId);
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
