# WhatsApp Queue - Page Refresh Fix

## Issue
Queue was getting stuck after page refresh - widget showed "Sending Messages" but no progress.

## Root Cause
The queue manager was trying to auto-resume in the constructor, but it didn't have access to the `sendMessageFn` needed to actually send messages. The function is only available in the React component context (via tRPC mutation).

## Solution

### 1. Removed Auto-Resume from Constructor
**File:** `src/lib/whatsapp-queue.ts`

**Before:**
```typescript
private constructor() {
    this.loadQueue();
    // Resume processing if there's a pending queue
    if (this.queue && !this.queue.isAborted && this.queue.isProcessing) {
        this.resumeProcessing(); // ❌ No sendMessageFn available
    }
}
```

**After:**
```typescript
private constructor() {
    this.loadQueue();
    // Note: Queue will be resumed when component subscribes and provides sendMessageFn
}
```

### 2. Added Auto-Resume to Widget Component
**File:** `src/components/admin/whatsapp/QueueStatusWidget.tsx`

**Added:**
```typescript
const sendQueuedMessageMutation = api.admin.whatsapp.sendQueuedMessage.useMutation();

useEffect(() => {
    const initialQueue = queueManager.getQueue();
    if (initialQueue) {
        setQueue(initialQueue);

        // Auto-resume queue if it's processing but stuck
        if (
            initialQueue.isProcessing && 
            !hasResumed &&
            !initialQueue.isAborted
        ) {
            const hasPending = initialQueue.messages.some(
                m => m.status === 'pending' || m.status === 'sending'
            );

            if (hasPending) {
                console.log('Auto-resuming queue after page load...');
                setHasResumed(true);
                
                // Resume processing with the send function
                setTimeout(() => {
                    queueManager.startProcessing(async (gymId, memberId, message) => {
                        try {
                            const result = await sendQueuedMessageMutation.mutateAsync({
                                gymId,
                                memberId,
                                message,
                            });
                            return result;
                        } catch (error: any) {
                            return {
                                success: false,
                                data: { error: error.message || "Failed to send message" }
                            };
                        }
                    });
                }, 1000); // Small delay to ensure component is mounted
            }
        }
    }
}, [hasResumed, sendQueuedMessageMutation]);
```

### 3. Updated startProcessing to Handle Resume
**File:** `src/lib/whatsapp-queue.ts`

**Added checks:**
```typescript
async startProcessing(sendMessageFn) {
    if (!this.queue) {
        return;
    }

    // If already processing, don't start again
    if (this.isProcessing) {
        console.log('Queue already processing, skipping...');
        return;
    }

    // Check if there are pending messages
    const hasPending = this.queue.messages.some(
        m => m.status === 'pending' || m.status === 'sending'
    );

    if (!hasPending && !this.queue.isProcessing) {
        console.log('No pending messages in queue');
        return;
    }

    // Reset any "sending" status to "pending" (in case of page refresh)
    this.queue.messages.forEach(msg => {
        if (msg.status === 'sending') {
            msg.status = 'pending';
        }
    });

    // ... continue processing
}
```

## How It Works Now

### Initial Send
```
1. User clicks "Send to X Members"
2. BulkMessageModal creates queue
3. BulkMessageModal calls startProcessing with sendMessageFn
4. Queue starts sending messages
5. Widget displays progress
```

### After Page Refresh
```
1. Page reloads
2. QueueManager constructor loads queue from localStorage
3. QueueStatusWidget mounts
4. Widget's useEffect detects pending queue
5. Widget calls startProcessing with sendMessageFn
6. Queue resumes from where it left off
7. Widget displays progress
```

## Testing

### Test 1: Normal Flow
1. Select 5 members
2. Send message
3. Wait for completion
4. ✅ Should complete successfully

### Test 2: Page Refresh During Send
1. Select 10 members
2. Send message
3. Wait until 3 sent
4. Refresh page (F5)
5. ✅ Widget should reappear
6. ✅ Should show "3 of 10 sent"
7. ✅ Should continue sending from message 4

### Test 3: Multiple Refreshes
1. Start sending to 20 members
2. Refresh after 5 sent
3. Refresh again after 10 sent
4. ✅ Should continue each time
5. ✅ Should complete all 20

### Test 4: Close Tab and Reopen
1. Start sending to 15 members
2. Wait until 5 sent
3. Close browser tab
4. Reopen same URL
5. ✅ Widget should reappear
6. ✅ Should resume from message 6

## Debug Logs

Added console logs to help debug:
- `"Auto-resuming queue after page load..."` - When auto-resume triggers
- `"Queue already processing, skipping..."` - When trying to start already running queue
- `"No pending messages in queue"` - When queue is complete
- `"Starting queue processing..."` - When queue starts/resumes

Check browser console for these messages.

## Edge Cases Handled

1. **Double Start Prevention** - Won't start queue twice if already running
2. **Sending Status Reset** - Resets "sending" to "pending" on refresh
3. **Component Mount Delay** - 1 second delay ensures component is ready
4. **hasResumed Flag** - Prevents multiple resume attempts
5. **Pending Check** - Only resumes if there are actually pending messages

## Files Modified

1. `src/lib/whatsapp-queue.ts` - Removed auto-resume from constructor, improved startProcessing
2. `src/components/admin/whatsapp/QueueStatusWidget.tsx` - Added auto-resume logic with sendMessageFn

## Status

✅ **FIXED** - Queue now properly resumes after page refresh

## Next Steps

If you still experience issues:
1. Check browser console for error messages
2. Verify localStorage contains queue data:
   ```javascript
   JSON.parse(localStorage.getItem('whatsapp_message_queue'))
   ```
3. Check network tab for API calls
4. Verify tRPC mutation is working
