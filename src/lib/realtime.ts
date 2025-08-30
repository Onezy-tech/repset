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

// Helper function to add a connection
export function addConnection(connectionId: string, ticketId: string, controller: ReadableStreamDefaultController) {
  connections.set(connectionId, controller);
  
  if (!ticketSubscribers.has(ticketId)) {
    ticketSubscribers.set(ticketId, new Set());
  }
  ticketSubscribers.get(ticketId)!.add(connectionId);
}

// Helper function to remove a connection
export function removeConnection(connectionId: string, ticketId: string) {
  connections.delete(connectionId);
  const subscribers = ticketSubscribers.get(ticketId);
  if (subscribers) {
    subscribers.delete(connectionId);
    if (subscribers.size === 0) {
      ticketSubscribers.delete(ticketId);
    }
  }
}
