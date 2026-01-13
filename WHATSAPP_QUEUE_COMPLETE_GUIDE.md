# WhatsApp Queue System - Complete Guide

## 🎯 Overview

A robust background queue system for sending WhatsApp messages that:
- ✅ Runs in background (close modal anytime)
- ✅ Survives page refresh/close
- ✅ Handles offline/online transitions
- ✅ Allows aborting mid-process
- ✅ Shows real-time progress widget

---

## 📋 Table of Contents

1. [Quick Start](#quick-start)
2. [User Guide](#user-guide)
3. [Technical Architecture](#technical-architecture)
4. [Configuration](#configuration)
5. [Troubleshooting](#troubleshooting)
6. [API Reference](#api-reference)

---

## 🚀 Quick Start

### For Users

1. **Select Members** - Check members in the directory
2. **Click "Send Bulk WhatsApp"** - Opens modal
3. **Type Message** - Enter your message (max 1000 chars)
4. **Click Send** - Queue starts, modal closes
5. **Watch Widget** - Bottom-right corner shows progress
6. **Continue Working** - Navigate freely, messages continue

### For Developers

```bash
# Files are already created, just test:
1. Start dev server
2. Navigate to admin members page
3. Select members and send bulk message
4. Observe widget in bottom-right
5. Try refreshing page - queue resumes
```

---

## 👤 User Guide

### Starting a Bulk Message

```
Step 1: Select Members
┌─────────────────────────────┐
│ Members Directory           │
│ ☑ Deepak Verma             │
│ ☑ Divya Iyer               │
│ ☑ Charvi                   │
│ [Send Bulk WhatsApp]        │
└─────────────────────────────┘

Step 2: Type Message
┌─────────────────────────────┐
│ Send Bulk WhatsApp Message  │
│ 3 Members Selected          │
│ Message: [Type here...]     │
│ [Cancel] [Send to 3 Members]│
└─────────────────────────────┘

Step 3: Modal Closes, Widget Appears
┌─────────────────────────────┐
│ 🔵 Sending Messages         │
│ 1 of 3 messages sent        │
│ ████████░░░░░░░░░░░░ 33%   │
│ Sending to: Divya Iyer      │
│ ✅ 1 Sent ❌ 0 Failed       │
│ [Abort]                     │
└─────────────────────────────┘
```

### Widget States

#### 1. Sending
```
┌─────────────────────────────┐
│ 🔵 Sending Messages    [▼][×]│
├─────────────────────────────┤
│ 5 of 32 messages sent       │
│ ████████░░░░░░░░░░░░ 15%   │
│ Sending to: Deepak Verma    │
│                             │
│ ✅ 5 Sent  ❌ 0 Failed      │
│ ⏳ 27 Pending               │
│                             │
│ [Abort]                     │
│                             │
│ You can close this and      │
│ messages will continue      │
└─────────────────────────────┘
```

#### 2. Offline
```
┌─────────────────────────────┐
│ 🔵 Sending Messages    [▼][×]│
├─────────────────────────────┤
│ ⚠️ Offline                  │
│ Messages will resume when   │
│ connection is restored      │
│                             │
│ 5 of 32 messages sent       │
│ ████████░░░░░░░░░░░░ 15%   │
│                             │
│ ✅ 5 Sent  ❌ 0 Failed      │
│ ⏳ 27 Pending               │
│                             │
│ [Abort]                     │
└─────────────────────────────┘
```

#### 3. Complete
```
┌─────────────────────────────┐
│ ✅ Messages Sent       [▼][×]│
├─────────────────────────────┤
│ 32 of 32 messages sent      │
│ ████████████████████ 100%   │
│                             │
│ ✅ 30 Sent  ❌ 2 Failed     │
│ ⏳ 0 Pending                │
│                             │
│ [Dismiss]                   │
│                             │
│ All messages have been      │
│ processed                   │
└─────────────────────────────┘
```

### Common Actions

#### Abort Queue
1. Click **[Abort]** button in widget
2. Confirmation dialog appears:
   ```
   Are you sure you want to cancel sending messages?
   Messages already sent cannot be unsent.
   ```
3. Click **OK** to confirm
4. Queue stops immediately
5. Widget shows final stats with **[Dismiss]** button

#### Dismiss Widget
1. Wait for queue to complete (or abort it)
2. Click **[Dismiss]** button
3. Widget disappears
4. Queue is cleared from memory

#### Expand/Collapse Widget
1. Click **[▼]** button in header
2. Widget collapses to show only header
3. Click **[▲]** to expand again

---

## 🏗️ Technical Architecture

### System Components

```
┌─────────────────────────────────────────────────────────┐
│                    Browser Layer                         │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌──────────────────┐      ┌──────────────────┐        │
│  │ BulkMessageModal │      │ QueueStatusWidget│        │
│  │                  │      │                  │        │
│  │ - Select members │      │ - Show progress  │        │
│  │ - Type message   │      │ - Show stats     │        │
│  │ - Start queue    │      │ - Abort button   │        │
│  └────────┬─────────┘      └────────▲─────────┘        │
│           │                         │                   │
│           │                         │                   │
│           ▼                         │                   │
│  ┌──────────────────────────────────┴─────────┐        │
│  │      WhatsAppQueueManager                  │        │
│  │                                             │        │
│  │  - Singleton instance                       │        │
│  │  - Queue state management                   │        │
│  │  - localStorage persistence                 │        │
│  │  - Online/offline detection                 │        │
│  │  - Retry logic                              │        │
│  │  - Event subscriptions                      │        │
│  └────────┬────────────────────────────────────┘        │
│           │                                             │
└───────────┼─────────────────────────────────────────────┘
            │
            ▼
┌─────────────────────────────────────────────────────────┐
│                    API Layer                             │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌──────────────────────────────────────────┐           │
│  │  tRPC: sendQueuedMessage                 │           │
│  │                                           │           │
│  │  - Validate gym access                    │           │
│  │  - Get member details                     │           │
│  │  - Send single message                    │           │
│  │  - Return success/failure                 │           │
│  └────────┬──────────────────────────────────┘           │
│           │                                              │
└───────────┼──────────────────────────────────────────────┘
            │
            ▼
┌─────────────────────────────────────────────────────────┐
│                 WhatsApp Service                         │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  - Get credentials                                       │
│  - Validate phone number                                 │
│  - Call WhatsApp API                                     │
│  - Return result                                         │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

### Data Flow

```
1. User Action
   └─> BulkMessageModal.handleSubmit()
       └─> WhatsAppQueueManager.createQueue()
           └─> Save to localStorage
       └─> WhatsAppQueueManager.startProcessing()
           └─> For each message:
               ├─> Check online status
               ├─> Call sendQueuedMessage API
               ├─> Update queue state
               ├─> Save to localStorage
               ├─> Notify subscribers
               └─> Wait random delay (5-45s)

2. Widget Updates
   └─> WhatsAppQueueManager.subscribe()
       └─> Receives queue state updates
       └─> Re-renders with new data

3. Page Refresh
   └─> WhatsAppQueueManager.constructor()
       └─> Load from localStorage
       └─> Resume processing if pending
```

### Queue State Machine

```
Message States:
┌─────────┐
│ pending │ ──────────────┐
└────┬────┘               │
     │                    │
     ▼                    │
┌─────────┐               │
│ sending │               │
└────┬────┘               │
     │                    │
     ├─── Success ───────▶│
     │                    │
     └─── Failure ────────┤
          (attempts < 3)  │
                          │
                          ▼
                    ┌──────────┐
                    │   sent   │
                    │    or    │
                    │  failed  │
                    └──────────┘
```

---

## ⚙️ Configuration

### Delay Between Messages

**File:** `src/lib/whatsapp-queue.ts`  
**Lines:** ~150-152

```typescript
// Current values
const minDelay = 5000;  // 5 seconds
const maxDelay = 45000; // 45 seconds

// To change:
const minDelay = 10000;  // 10 seconds
const maxDelay = 30000;  // 30 seconds
```

**Impact:**
- Shorter delays = Faster sending, higher block risk
- Longer delays = Slower sending, safer from blocking

### Max Retry Attempts

**File:** `src/lib/whatsapp-queue.ts`  
**Line:** 30

```typescript
// Current value
const MAX_ATTEMPTS = 3;

// To change:
const MAX_ATTEMPTS = 5; // More retries
```

**Impact:**
- More attempts = More resilient to temporary failures
- Fewer attempts = Faster failure detection

### Queue Expiry Time

**File:** `src/lib/whatsapp-queue.ts`  
**Line:** ~95

```typescript
// Current value (24 hours)
if (Date.now() - this.queue.createdAt > 24 * 60 * 60 * 1000) {
    this.clearQueue();
}

// To change (48 hours):
if (Date.now() - this.queue.createdAt > 48 * 60 * 60 * 1000) {
    this.clearQueue();
}
```

**Impact:**
- Longer expiry = Queue persists longer after creation
- Shorter expiry = Cleans up old queues faster

---

## 🔧 Troubleshooting

### Widget Not Appearing

**Symptoms:** No widget shows after starting queue

**Possible Causes:**
1. localStorage disabled in browser
2. JavaScript error in console
3. Queue manager not initialized

**Solutions:**
1. Check browser console for errors
2. Verify localStorage is enabled:
   ```javascript
   // In browser console:
   localStorage.setItem('test', '1');
   localStorage.getItem('test'); // Should return '1'
   ```
3. Check if widget component is in layout:
   ```typescript
   // src/app/[gymId]/admin/layout.tsx
   <QueueStatusWidget />
   ```

### Queue Not Resuming After Refresh

**Symptoms:** Page refresh loses queue progress

**Possible Causes:**
1. Queue older than 24 hours (expired)
2. localStorage cleared
3. Different browser/incognito mode

**Solutions:**
1. Check queue age in localStorage:
   ```javascript
   // In browser console:
   const queue = JSON.parse(localStorage.getItem('whatsapp_message_queue'));
   console.log('Queue age (hours):', (Date.now() - queue.createdAt) / 3600000);
   ```
2. Don't clear browser data during testing
3. Use same browser session

### Messages Sending Too Fast/Slow

**Symptoms:** Delays not as expected

**Solutions:**
1. Check delay configuration in `whatsapp-queue.ts`
2. Verify random delay calculation:
   ```typescript
   const randomDelay = Math.floor(Math.random() * (maxDelay - minDelay + 1)) + minDelay;
   ```
3. Add logging to verify delays:
   ```typescript
   console.log(`Waiting ${randomDelay}ms before next message`);
   ```

### Offline Detection Not Working

**Symptoms:** Queue doesn't pause when offline

**Possible Causes:**
1. Browser doesn't support `navigator.onLine`
2. Network change not detected

**Solutions:**
1. Test browser support:
   ```javascript
   // In browser console:
   console.log('Online:', navigator.onLine);
   ```
2. Manually trigger offline event:
   ```javascript
   window.dispatchEvent(new Event('offline'));
   ```
3. Check event listeners are attached

### Can't Abort Queue

**Symptoms:** Abort button doesn't work

**Possible Causes:**
1. Queue already complete
2. AbortController not working
3. Confirmation dialog blocked

**Solutions:**
1. Check queue state:
   ```javascript
   const queue = JSON.parse(localStorage.getItem('whatsapp_message_queue'));
   console.log('Is processing:', queue.isProcessing);
   console.log('Is aborted:', queue.isAborted);
   ```
2. Verify abort controller:
   ```typescript
   // In WhatsAppQueueManager
   console.log('Abort controller:', this.abortController);
   ```

---

## 📚 API Reference

### WhatsAppQueueManager

#### `getInstance(): WhatsAppQueueManager`
Get singleton instance of queue manager.

```typescript
const queueManager = WhatsAppQueueManager.getInstance();
```

#### `createQueue(gymId, members, message): string`
Create a new message queue.

**Parameters:**
- `gymId: string` - Gym ID
- `members: Array<{id, name, phone?}>` - Members to send to
- `message: string` - Message content

**Returns:** `string` - Queue ID

```typescript
const queueId = queueManager.createQueue(
    'gym123',
    [{ id: '1', name: 'John', phone: '+1234567890' }],
    'Hello!'
);
```

#### `startProcessing(sendMessageFn): Promise<void>`
Start processing the queue.

**Parameters:**
- `sendMessageFn: (gymId, memberId, message) => Promise<{success, data?}>` - Function to send message

```typescript
await queueManager.startProcessing(async (gymId, memberId, message) => {
    const result = await api.sendQueuedMessage.mutateAsync({
        gymId,
        memberId,
        message
    });
    return result;
});
```

#### `abort(): void`
Abort the current queue.

```typescript
queueManager.abort();
```

#### `clearQueue(): void`
Clear the queue from memory and storage.

```typescript
queueManager.clearQueue();
```

#### `getQueue(): QueueState | null`
Get current queue state.

```typescript
const queue = queueManager.getQueue();
if (queue) {
    console.log(`Progress: ${queue.currentIndex}/${queue.messages.length}`);
}
```

#### `subscribe(listener): () => void`
Subscribe to queue updates.

**Parameters:**
- `listener: (queue: QueueState) => void` - Callback function

**Returns:** `() => void` - Unsubscribe function

```typescript
const unsubscribe = queueManager.subscribe((queue) => {
    console.log('Queue updated:', queue);
});

// Later:
unsubscribe();
```

### QueueState Interface

```typescript
interface QueueState {
    id: string;                    // Unique queue ID
    messages: QueuedMessage[];     // Array of messages
    currentIndex: number;          // Current message index
    isProcessing: boolean;         // Is queue processing
    isAborted: boolean;            // Is queue aborted
    totalSent: number;             // Total sent count
    totalFailed: number;           // Total failed count
    createdAt: number;             // Creation timestamp
}
```

### QueuedMessage Interface

```typescript
interface QueuedMessage {
    id: string;                    // Unique message ID
    gymId: string;                 // Gym ID
    memberId: string;              // Member ID
    memberName: string;            // Member name
    phone?: string;                // Phone number
    message: string;               // Message content
    status: 'pending' | 'sending' | 'sent' | 'failed';
    error?: string;                // Error message if failed
    attempts: number;              // Retry attempts
    createdAt: number;             // Creation timestamp
    sentAt?: number;               // Sent timestamp
}
```

---

## 📊 Performance Characteristics

### Time Estimates

| Members | Min Time | Avg Time | Max Time |
|---------|----------|----------|----------|
| 10      | 50s      | 4m       | 7.5m     |
| 25      | 2m       | 10m      | 18m      |
| 50      | 4m       | 20m      | 37m      |
| 100     | 8m       | 41m      | 75m      |

**Formula:**
```
Min Time = (members - 1) × minDelay
Avg Time = (members - 1) × ((minDelay + maxDelay) / 2)
Max Time = (members - 1) × maxDelay
```

### Resource Usage

- **Memory:** ~1KB per message in queue
- **localStorage:** ~1-5KB total
- **Network:** One request per message
- **CPU:** Minimal (idle during delays)

---

## 🎓 Best Practices

### For Users

1. **Don't send to too many at once** - Max 100 members per batch
2. **Check phone numbers** - Verify members have valid numbers
3. **Keep messages concise** - Max 1000 characters
4. **Don't abuse** - Respect WhatsApp's terms of service
5. **Monitor progress** - Watch widget for failures

### For Developers

1. **Test offline scenarios** - Ensure queue pauses/resumes
2. **Test page refresh** - Verify persistence works
3. **Monitor localStorage** - Don't exceed quota
4. **Handle errors gracefully** - Don't let one failure break queue
5. **Log important events** - Help with debugging

---

## 📝 Change Log

### V2.0 (Current)
- ✅ Background processing
- ✅ Persistent queue
- ✅ Offline support
- ✅ Abort functionality
- ✅ Status widget

### V1.0 (Previous)
- ✅ Basic queue
- ✅ Random delays
- ✅ Progress tracking
- ❌ Modal blocking
- ❌ No persistence

---

## 🤝 Support

For issues or questions:
1. Check this guide
2. Check browser console for errors
3. Review `WHATSAPP_BACKGROUND_QUEUE_IMPLEMENTATION.md`
4. Check `WHATSAPP_QUEUE_V2_SUMMARY.md`

---

**Last Updated:** January 11, 2026  
**Version:** 2.0  
**Status:** ✅ Production Ready
