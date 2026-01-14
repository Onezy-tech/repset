# Global Socket Setup Documentation

## Overview

The platform now has a **global socket connection** that maintains a persistent connection to your Render server throughout the entire admin session. This means hardware events are received in real-time on any admin page, not just the biometric panel.

## Architecture

```
Hardware ↔ Render Server (Socket.IO Server) ↔ Platform (Socket.IO Client) ↔ Admin Pages
```

## Setup

### 1. Environment Variables

Make sure these are set in your `.env` file:

```env
NEXT_PUBLIC_SOCKET_SERVER_URL=https://your-render-server.onrender.com
SOCKET_SECRET=your-secret-key
```

### 2. How It Works

- **SocketProvider** wraps all admin pages via `src/app/[gymId]/admin/layout.tsx`
- Connection is established once when admin enters any admin page
- Connection persists across page navigation within admin section
- All components can access the socket via `useSocket()` hook

## Usage

### Basic Usage - Listen to Events

```tsx
"use client";

import { useSocket } from "@/contexts/SocketContext";
import { useEffect } from "react";

export function MyComponent() {
    const { addEventListener, isBridgeOnline } = useSocket();

    useEffect(() => {
        const unsubscribe = addEventListener("hardware-event", (data) => {
            console.log("Hardware event:", data);
            // Handle the event
        });

        return () => unsubscribe(); // Cleanup
    }, [addEventListener]);

    return <div>Bridge Status: {isBridgeOnline ? "Online" : "Offline"}</div>;
}
```

### Send Commands to Hardware

```tsx
"use client";

import { useSocket } from "@/contexts/SocketContext";

export function UnlockButton() {
    const { sendCommand, isBridgeOnline } = useSocket();

    const handleUnlock = () => {
        if (!isBridgeOnline) {
            alert("Bridge is offline");
            return;
        }

        sendCommand("UNLOCK", { userId: "ADMIN_OVERRIDE" });
    };

    return (
        <button onClick={handleUnlock} disabled={!isBridgeOnline}>
            Unlock Gate
        </button>
    );
}
```

### Using the useHardwareEvents Hook

For simpler access to recent events:

```tsx
"use client";

import { useHardwareEvents } from "@/hooks/useHardwareEvents";

export function RecentActivity() {
    const { recentEvents, isBridgeOnline } = useHardwareEvents();

    return (
        <div>
            <h3>Recent Events ({recentEvents.length})</h3>
            {recentEvents.map((event) => (
                <div key={event.timestamp}>
                    {event.type}: {event.userName || event.userId}
                </div>
            ))}
        </div>
    );
}
```

## Components

### 1. SocketProvider (`src/contexts/SocketContext.tsx`)

The main context provider that manages the socket connection.

**Props:**
- `gymId`: The gym ID to connect to

**Provides:**
- `socket`: Raw Socket.IO instance (use with caution)
- `isBridgeOnline`: Boolean indicating if hardware bridge is online
- `isConnected`: Boolean indicating if socket is connected to server
- `sendCommand(action, data)`: Send commands to hardware
- `addEventListener(event, handler)`: Subscribe to events

### 2. GlobalSocketNotifications (`src/components/admin/GlobalSocketNotifications.tsx`)

Shows real-time notifications for hardware events in the top-right corner.

**Features:**
- Connection status badge
- Toast notifications for check-ins, enrollments, unauthorized access
- Auto-dismiss after 5 seconds

### 3. RealtimeAttendanceWidget (`src/components/admin/RealtimeAttendanceWidget.tsx`)

Example widget showing recent check-ins. Can be added to any admin page:

```tsx
import { RealtimeAttendanceWidget } from "@/components/admin/RealtimeAttendanceWidget";

export default function DashboardPage() {
    return (
        <div>
            <h1>Dashboard</h1>
            <RealtimeAttendanceWidget />
        </div>
    );
}
```

## Event Types

### Hardware Events (from Render server)

- `ATTENDANCE`: Member check-in
- `ENROLL_FINGERPRINT_SUCCESS`: Fingerprint enrolled successfully
- `ENROLL_FACE_SUCCESS`: Face ID enrolled successfully
- `ENROLL_FINGERPRINT_FAILED`: Fingerprint enrollment failed
- `ENROLL_FACE_FAILED`: Face ID enrollment failed
- `UNAUTHORIZED_ACCESS`: Unknown user attempted access

### Commands (to Render server)

- `UNLOCK`: Unlock the gate
- `ENROLL_FINGERPRINT`: Start fingerprint enrollment
- `ENROLL_FACE`: Start face ID enrollment

## Benefits

✅ **Always Connected**: Socket stays connected across all admin pages
✅ **Real-time Updates**: Receive hardware events instantly anywhere in admin panel
✅ **Global Notifications**: See check-ins and events without being on biometric page
✅ **Easy Integration**: Simple hooks to add real-time features to any component
✅ **Automatic Reconnection**: Handles disconnections and reconnects automatically
✅ **Type-Safe**: Full TypeScript support

## Troubleshooting

### Socket not connecting

1. Check environment variables are set correctly
2. Verify Render server is running
3. Check browser console for connection errors
4. Ensure user has admin/staff permissions for the gym

### Events not received

1. Check `isBridgeOnline` status - hardware bridge must be online
2. Verify Render server is forwarding events correctly
3. Check browser console for event logs

### Multiple duplicate events

The system has built-in deduplication, but if you still see duplicates:
1. Check if you have multiple event listeners registered
2. Ensure cleanup functions are called properly in useEffect

## Example: Adding Real-time Features to Dashboard

```tsx
"use client";

import { useHardwareEvents } from "@/hooks/useHardwareEvents";
import { RealtimeAttendanceWidget } from "@/components/admin/RealtimeAttendanceWidget";

export default function DashboardPage() {
    const { recentEvents, isBridgeOnline } = useHardwareEvents();

    const todayCheckIns = recentEvents.filter(
        (e) => e.type === "ATTENDANCE" && isToday(e.timestamp)
    ).length;

    return (
        <div className="grid grid-cols-3 gap-6">
            <div className="col-span-2">
                <h1>Dashboard</h1>
                <div className="stats">
                    <div>Today's Check-ins: {todayCheckIns}</div>
                    <div>Bridge: {isBridgeOnline ? "Online" : "Offline"}</div>
                </div>
            </div>
            <div>
                <RealtimeAttendanceWidget />
            </div>
        </div>
    );
}
```

## Security

- Socket authentication is handled server-side via `/api/socket/auth`
- `SOCKET_SECRET` never reaches the client
- Only authenticated admin/staff users can connect
- Each connection is scoped to a specific gym
