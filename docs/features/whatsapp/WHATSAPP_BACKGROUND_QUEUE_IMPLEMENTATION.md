# WhatsApp Background Queue Implementation

## Overview
Implemented a robust background queue system for WhatsApp messaging with persistence, offline support, and abort functionality.

## Key Features

### 1. Background Processing ✅
- Messages continue sending even after modal is closed
- User can navigate away and messages keep sending
- Queue runs independently in the background

### 2. Offline Resilience ✅
- Queue automatically pauses when internet connection is lost
- Resumes automatically when connection is restored
- Messages are persisted in localStorage

### 3. Page Refresh/Close Handling ✅
- Queue state saved to localStorage
- Automatically resumes after page refresh
- Survives browser tab close/reopen (within 24 hours)

### 4. Abort Functionality ✅
- "Abort" button to cancel queue processing
- Confirmation dialog to prevent accidental cancellation
- Messages already sent cannot be unsent

### 5. Real-time Status Widget ✅
- Fixed widget in bottom-right corner
- Shows progress, current member, and stats
- Expandable/collapsible interface
- Offline indicator

## Files Created

### 1. `src/lib/whatsapp-queue.ts`
**WhatsApp Queue Manager** - Core queue management system

**Features:**
- Singleton pattern for global queue access
- localStorage persistence
- Automatic resume on page load
- Online/offline detection
- Abort controller for cancellation
- Retry logic (max 3 attempts per message)
- Random delays (5-45 seconds) between messages
- Event subscription system for real-time updates

**Key Methods:**
```typescript
- createQueue(gymId, members, message): string
- startProcessing(sendMessageFn): Promise<void>
- abort(): void
- clearQueue(): void
- getQueue(): QueueState | null
- subscribe(listener): () => void
```

### 2. `src/components/admin/whatsapp/QueueStatusWidget.tsx`
**Background Status Widget** - UI component showing queue progress

**Features:**
- Fixed position in bottom-right corner
- Real-time progress bar
- Current member being messaged
- Success/Failed/Pending counts
- Offline warning indicator
- Abort button with confirmation
- Dismiss button when complete
- Expandable/collapsible

**UI States:**
- Sending: Shows progress, current member, abort button
- Offline: Shows warning, queue paused message
- Complete: Shows final stats, dismiss button
- Hidden: When no active queue

### 3. Updated `src/components/admin/whatsapp/BulkMessageModal.tsx`
**Simplified Modal** - Now just initiates the queue

**Changes:**
- Removed inline progress tracking
- Removed results display
- Modal closes immediately after starting queue
- Queue continues in background via widget
- Cleaner, simpler UI

### 4. Updated `src/app/[gymId]/admin/layout.tsx`
**Admin Layout** - Added queue widget to all admin pages

**Change:**
- Added `<QueueStatusWidget />` component
- Widget visible across all admin pages
- Persists during navigation

## User Flow

### Starting Messages
```
1. User selects members
2. User types message
3. User clicks "Send to X Members"
4. Queue created and started
5. Modal closes immediately
6. Widget appears in bottom-right
7. User can continue working
```

### During Sending
```
Widget shows:
- Progress bar (e.g., 15%)
- "5 of 32 messages sent"
- "Sending to: Deepak Verma"
- ✅ 5 Sent | ❌ 0 Failed | ⏳ 27 Pending
- [Abort] button
```

### If Internet Disconnects
```
Widget shows:
- ⚠️ Offline warning
- "Messages will resume when connection is restored"
- Queue automatically pauses
- Resumes when online
```

### If User Refreshes Page
```
1. Page reloads
2. Queue manager loads from localStorage
3. Widget reappears with current progress
4. Queue resumes from where it left off
```

### Aborting
```
1. User clicks [Abort]
2. Confirmation dialog appears
3. If confirmed:
   - Queue stops immediately
   - Widget shows final stats
   - [Dismiss] button appears
```

### Completion
```
Widget shows:
- "Messages Sent" title
- Final progress (100%)
- ✅ 30 Sent | ❌ 2 Failed | ⏳ 0 Pending
- [Dismiss] button
- "All messages have been processed"
```

## Technical Implementation

### Queue State Persistence
```typescript
interface QueueState {
    id: string;
    messages: QueuedMessage[];
    currentIndex: number;
    isProcessing: boolean;
    isAborted: boolean;
    totalSent: number;
    totalFailed: number;
    createdAt: number;
}
```

Stored in: `localStorage['whatsapp_message_queue']`
Expires: 24 hours after creation

### Message States
- `pending`: Waiting to be sent
- `sending`: Currently being sent
- `sent`: Successfully sent
- `failed`: Failed after max attempts

### Retry Logic
- Max attempts: 3 per message
- On failure: Status set to 'pending' for retry
- After 3 failures: Status set to 'failed'
- Failed messages don't block queue

### Delay Configuration
Located in `src/lib/whatsapp-queue.ts` (lines ~150-152):
```typescript
const minDelay = 5000;  // 5 seconds
const maxDelay = 45000; // 45 seconds
```

### Online/Offline Detection
```typescript
// Monitors navigator.onLine
// Listens to 'online' and 'offline' events
// Automatically pauses/resumes queue
```

## Benefits

| Feature | Before | After |
|---------|--------|-------|
| **Modal Blocking** | ❌ Must stay open | ✅ Can close immediately |
| **Page Refresh** | ❌ Loses progress | ✅ Resumes automatically |
| **Offline Handling** | ❌ Fails completely | ✅ Pauses and resumes |
| **Abort Option** | ❌ No way to cancel | ✅ Abort button |
| **Progress Visibility** | ❌ Only in modal | ✅ Widget always visible |
| **Multi-tasking** | ❌ Blocked | ✅ Full navigation |

## Configuration

### Adjust Delays
Edit `src/lib/whatsapp-queue.ts` (lines ~150-152):
```typescript
const minDelay = 5000;  // Change minimum (milliseconds)
const maxDelay = 45000; // Change maximum (milliseconds)
```

### Adjust Max Attempts
Edit `src/lib/whatsapp-queue.ts` (line 30):
```typescript
const MAX_ATTEMPTS = 3; // Change retry attempts
```

### Adjust Queue Expiry
Edit `src/lib/whatsapp-queue.ts` (line ~95):
```typescript
if (Date.now() - this.queue.createdAt > 24 * 60 * 60 * 1000) {
    // Change 24 to desired hours
}
```

## Testing Scenarios

### Test 1: Basic Flow
1. Select 5 members
2. Type message
3. Click send
4. Modal closes
5. Widget appears
6. Wait for completion
7. Verify all sent

### Test 2: Close Modal
1. Start sending to 10 members
2. Close modal immediately
3. Verify widget continues
4. Verify messages still sending

### Test 3: Page Refresh
1. Start sending to 20 members
2. Wait until 5 sent
3. Refresh page
4. Verify widget reappears
5. Verify queue resumes from message 6

### Test 4: Offline/Online
1. Start sending
2. Disconnect internet
3. Verify offline warning
4. Reconnect internet
5. Verify queue resumes

### Test 5: Abort
1. Start sending to 15 members
2. Wait until 3 sent
3. Click Abort
4. Confirm
5. Verify queue stops
6. Verify 3 sent, rest pending

## Troubleshooting

**Q: Widget doesn't appear**
A: Check browser console for errors, ensure localStorage is enabled

**Q: Queue doesn't resume after refresh**
A: Check if queue is older than 24 hours (auto-expires)

**Q: Messages sending too fast**
A: Increase minDelay in whatsapp-queue.ts

**Q: Offline detection not working**
A: Check browser supports navigator.onLine API

**Q: Can't abort queue**
A: Check if queue is already complete or aborted

## Future Enhancements

Potential improvements:
- Pause/Resume button (in addition to abort)
- Retry failed messages button
- Export results to CSV
- Queue history/logs
- Multiple concurrent queues
- Priority queue support
- Scheduled sending
- Rate limit configuration UI
