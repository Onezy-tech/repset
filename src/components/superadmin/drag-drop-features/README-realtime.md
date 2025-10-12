# Real-time Feature Management

This document explains the real-time updates implementation for the feature management system.

## Overview

The feature management page now supports real-time updates using Socket.IO, allowing multiple administrators to see changes made by others in real-time.

## Architecture

### Client Side
- `useRealTimeUpdates` hook manages WebSocket connections
- Automatically connects when the component mounts
- Handles reconnection with exponential backoff
- Displays real-time updates in the UI

### Server Side
- Custom Node.js server (`server.js`) initializes Socket.IO
- Socket events are handled for feature operations
- Real-time broadcasts are sent from the feature management service

## Setup

1. **Environment Variables**
   Add to your `.env` file:
   ```
   NEXT_PUBLIC_WEBSOCKET_URL="http://localhost:3000"
   ```

2. **Start the Server**
   Use the custom server instead of the default Next.js dev server:
   ```bash
   npm run dev
   ```

3. **Alternative Development**
   If you need to use the standard Next.js dev server:
   ```bash
   npm run dev:next
   ```

## Socket Events

### Client to Server
- `join-feature-management` - Join the feature management room
- `leave-feature-management` - Leave the feature management room
- `resolve-conflict` - Resolve a detected conflict
- `feature-operation` - Manual feature operation (for testing)

### Server to Client
- `feature-update` - Real-time feature operation update
- `feature-conflict` - Conflict detection notification
- `bulk-operation-update` - Bulk operation progress
- `conflict-resolved` - Conflict resolution confirmation

## Real-time Events

The following operations trigger real-time updates:

1. **Feature Assignment** - When a feature is assigned to a plan
2. **Feature Removal** - When a feature is removed from a plan
3. **Feature Move** - When a feature is moved between plans
4. **Bulk Operations** - When multiple features are assigned/removed
5. **Conflict Detection** - When concurrent modifications are detected

## Testing Real-time Updates

1. Open the feature management page in multiple browser tabs/windows
2. Make changes in one tab (drag/drop features, bulk operations)
3. Observe real-time updates appearing in other tabs
4. Check the browser console for connection status and events

## Troubleshooting

### Connection Issues
- Check that the custom server is running (`npm run dev`)
- Verify `NEXT_PUBLIC_WEBSOCKET_URL` environment variable
- Check browser console for WebSocket connection errors

### No Real-time Updates
- Ensure multiple clients are connected to the same room
- Check server logs for Socket.IO events
- Verify that feature operations are calling the broadcast methods

### Performance
- Real-time updates are throttled to prevent spam
- Connection uses exponential backoff for reconnection
- Updates are limited to the last 50 events per client

## Development Notes

- The Socket.IO server runs on the same port as Next.js
- Real-time updates are only sent to other clients (not the originator)
- Conflicts are detected but resolution is currently basic
- The system gracefully degrades if WebSocket is unavailable