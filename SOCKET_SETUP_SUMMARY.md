# Global Socket Setup - Summary

## What Was Done

Your platform now has a **persistent global socket connection** to your Render server that stays active across all admin pages.

## Files Created

1. **`src/contexts/SocketContext.tsx`** - Main socket context provider
2. **`src/components/admin/GlobalSocketNotifications.tsx`** - Real-time notification toasts
3. **`src/hooks/useHardwareEvents.ts`** - Simple hook for accessing hardware events
4. **`src/components/admin/RealtimeAttendanceWidget.tsx`** - Example widget component
5. **`docs/GLOBAL_SOCKET_SETUP.md`** - Complete documentation

## Files Modified

1. **`src/app/[gymId]/admin/layout.tsx`** - Added SocketProvider and GlobalSocketNotifications
2. **`src/components/admin/attendance/BiometricPanel.tsx`** - Refactored to use global socket

## How It Works Now

### Before
- Socket connection only existed in BiometricPanel
- Events only visible on biometric page
- Connection lost when navigating away

### After
- Socket connects once when entering admin section
- Connection persists across all admin pages
- Real-time notifications appear everywhere
- Any component can listen to hardware events

## Quick Start

### 1. Environment Variables
```env
NEXT_PUBLIC_SOCKET_SERVER_URL=https://your-render-server.onrender.com
SOCKET_SECRET=your-secret-key
```

### 2. Use in Any Admin Component
```tsx
import { useSocket } from "@/contexts/SocketContext";

export function MyComponent() {
    const { isBridgeOnline, sendCommand, addEventListener } = useSocket();
    
    // Listen to events
    useEffect(() => {
        const unsubscribe = addEventListener("hardware-event", (data) => {
            console.log("Event:", data);
        });
        return () => unsubscribe();
    }, [addEventListener]);
    
    // Send commands
    const unlock = () => sendCommand("UNLOCK", { userId: "ADMIN" });
    
    return <button onClick={unlock}>Unlock</button>;
}
```

### 3. Or Use the Simple Hook
```tsx
import { useHardwareEvents } from "@/hooks/useHardwareEvents";

export function MyComponent() {
    const { recentEvents, isBridgeOnline } = useHardwareEvents();
    
    return (
        <div>
            <p>Bridge: {isBridgeOnline ? "Online" : "Offline"}</p>
            <p>Recent events: {recentEvents.length}</p>
        </div>
    );
}
```

## Features

✅ Global socket connection across all admin pages
✅ Real-time notifications in top-right corner
✅ Connection status badge
✅ Easy-to-use hooks and context
✅ Automatic reconnection
✅ Event deduplication
✅ Type-safe with TypeScript
✅ Example components included

## Next Steps

1. Set your environment variables
2. Test the connection by navigating to any admin page
3. Check the connection status badge in top-right corner
4. Add `<RealtimeAttendanceWidget />` to your dashboard
5. Build custom components using `useSocket()` or `useHardwareEvents()`

See `docs/GLOBAL_SOCKET_SETUP.md` for complete documentation.
