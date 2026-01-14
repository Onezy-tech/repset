# WhatsApp Session Management Fix

## Problem Summary

The WhatsApp service had critical session management issues:

1. **Logout didn't clear credentials** - Clicking logout showed "logged out" but credentials remained in database
2. **Status showed "Connected" after logout** - UI displayed connected state even after disconnect
3. **Messages failed with cryptic errors** - "Attempted to use detached Frame" and "Execution context was destroyed"
4. **Phone logout not detected** - When user logged out from phone, service still showed connected
5. **Stale sessions caused failures** - Messages couldn't be sent after logout attempt

## Root Causes

### 1. Incomplete Disconnect Logic
**File:** `src/server/services/whatsapp/whatsappService.ts`

The `disconnect()` method called the BaaS API but never cleared stored credentials from the database. This meant:
- Credentials remained in `adminProfile.unofficialWhatsappClientId` and `unofficialWhatsappAPIKey`
- Status checks found credentials and reported "connected"
- Messages attempted to use stale credentials

### 2. Status Check Didn't Validate Session State
**File:** `src/server/services/whatsapp/whatsappService.ts`

The `getConnectionStatus()` method didn't handle disconnected sessions properly:
- Returned `hasCredentials: true` even when session was dead
- Didn't clear credentials when BaaS reported disconnection
- Didn't detect phone-side logouts

### 3. No Pre-Send Status Validation
**File:** `src/server/services/whatsapp/whatsappService.ts`

The `sendMessage()` method sent messages without checking current connection status:
- Didn't verify session was active before sending
- Cryptic BaaS errors weren't mapped to user-friendly messages
- Failed sessions weren't cleaned up

### 4. Frontend Didn't Verify Disconnect
**File:** `src/components/admin/whatsapp/WhatsAppSetupModal.tsx`

The UI assumed disconnect succeeded without verification:
- Didn't refetch status after disconnect
- Immediately showed "connection" step without confirming backend actually disconnected

### 5. Poor Error Mapping
**File:** `src/server/services/whatsapp/errorHandler.ts`

BaaS errors like "detached Frame" and "Execution context destroyed" weren't mapped to clear messages.

## Fixes Applied

### Fix 1: Clear Credentials on Disconnect ✅
**File:** `src/server/services/whatsapp/whatsappService.ts` (lines 172-195)

```typescript
async disconnect(adminId: string): Promise<void> {
    return WhatsAppErrorHandler.withErrorHandling(async () => {
        const credentials = await this.getStoredCredentials(adminId);

        if (!credentials) {
            throw new WhatsAppError(
                'No WhatsApp credentials found for admin',
                WhatsAppErrorCode.CREDENTIALS_NOT_FOUND
            );
        }

        try {
            // Attempt to disconnect from WhatsApp BaaS
            await this.apiClient.disconnect(credentials.apiKey, credentials.clientId);
        } catch (error) {
            // Log the error but continue with credential cleanup
            console.error('[DISCONNECT] Error disconnecting from BaaS:', error);
            // Don't throw - we still want to clear credentials even if BaaS disconnect fails
        }

        // CRITICAL FIX: Always clear stored credentials after disconnect
        // This ensures the UI shows disconnected state even if BaaS disconnect fails
        await this.clearCredentials(adminId);
    }, { operation: 'disconnect', adminId });
}
```

**Impact:** Credentials are now always cleared, ensuring UI shows disconnected state.

### Fix 2: Auto-Clear Dead Sessions ✅
**File:** `src/server/services/whatsapp/whatsappService.ts` (lines 132-175)

```typescript
async getConnectionStatus(adminId: string): Promise<WhatsAppConnectionStatus> {
    return WhatsAppErrorHandler.withErrorHandling(async () => {
        const credentials = await this.getStoredCredentials(adminId);

        if (!credentials) {
            return {
                ready: false,
                hasCredentials: false
            };
        }

        try {
            // Check connection status with BaaS
            const status = await this.apiClient.getStatus(credentials.apiKey, credentials.clientId);

            // CRITICAL FIX: If BaaS reports not ready, clear credentials
            // This handles the case where user logged out from phone
            if (!status.ready && !status.qr) {
                // No QR code and not ready means session is dead
                console.log('[STATUS] Session is dead, clearing credentials for', adminId);
                await this.clearCredentials(adminId);
                return {
                    ready: false,
                    hasCredentials: false
                };
            }

            return {
                ready: status.ready,
                qr: status.qr,
                name: status.name,
                hasCredentials: true
            };
        } catch (error) {
            // If credentials are invalid or client not found, clear them
            if (error instanceof Error && 
                (error.message.includes('Invalid API Key') || 
                 error.message.includes('Client not found') ||
                 error.message.includes('Unauthorized'))) {
                console.log('[STATUS] Invalid credentials detected, clearing for', adminId);
                await this.clearCredentials(adminId);
                return {
                    ready: false,
                    hasCredentials: false
                };
            }

            throw error;
        }
    }, { operation: 'getConnectionStatus', adminId });
}
```

**Impact:** Dead sessions are automatically detected and cleaned up.

### Fix 3: Pre-Send Status Check ✅
**File:** `src/server/services/whatsapp/whatsappService.ts` (lines 197-289)

```typescript
async sendMessage(
    adminId: string,
    phone: string,
    message: string
): Promise<WhatsAppMessageResult> {
    return WhatsAppErrorHandler.withErrorHandling(async () => {
        // Get stored credentials
        const credentials = await this.getStoredCredentials(adminId);

        if (!credentials) {
            throw new WhatsAppError(
                'No WhatsApp credentials found. Please set up WhatsApp integration first.',
                WhatsAppErrorCode.CREDENTIALS_NOT_FOUND
            );
        }

        // CRITICAL FIX: Check connection status before sending
        const status = await this.getConnectionStatus(adminId);
        if (!status.ready) {
            throw new WhatsAppError(
                'WhatsApp is not connected. Please scan the QR code to connect.',
                WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED
            );
        }

        // ... rest of send logic ...

        try {
            const result = await this.apiClient.sendMessage(
                credentials.apiKey,
                credentials.clientId,
                phoneResult.formatted,
                message.trim()
            );

            return {
                success: result.success !== false,
                message: result.message,
                phone: phoneResult.formatted
            };
        } catch (error) {
            // Map BaaS errors to user-friendly messages
            if (error instanceof Error) {
                if (error.message.includes('not ready') || 
                    error.message.includes('detached Frame') ||
                    error.message.includes('Execution context was destroyed')) {
                    // Clear credentials since session is dead
                    await this.clearCredentials(adminId);
                    throw new WhatsAppError(
                        'WhatsApp session has been disconnected. Please reconnect by scanning the QR code.',
                        WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED,
                        error
                    );
                }
            }

            throw new WhatsAppError(
                `Failed to send message: ${error instanceof Error ? error.message : 'Unknown error'}`,
                WhatsAppErrorCode.MESSAGE_SEND_FAILED,
                error
            );
        }
    }, { operation: 'sendMessage', adminId, phone: PhoneNumberService.maskPhoneNumber(phone) });
}
```

**Impact:** Messages are only sent when session is active, and dead sessions are cleaned up on error.

### Fix 4: Better Error Mapping ✅
**File:** `src/server/services/whatsapp/errorHandler.ts` (lines 60-80)

```typescript
// Handle detached frame errors (session disconnected)
if (errorMessage.includes('detached Frame') || 
    errorMessage.includes('Execution context was destroyed') ||
    errorMessage.includes('Frame was detached')) {
    return new WhatsAppError(
        'WhatsApp session has been disconnected. Please reconnect by scanning the QR code.',
        WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED,
        error
    );
}

// Handle client not found errors
if (errorMessage.includes('Client not found') || errorMessage.includes('client does not exist')) {
    return new WhatsAppError(
        'WhatsApp client not found. Please reconnect by scanning the QR code.',
        WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED,
        error
    );
}
```

**Impact:** Users see clear messages instead of cryptic BaaS errors.

### Fix 5: Frontend Verification ✅
**File:** `src/components/admin/whatsapp/WhatsAppSetupModal.tsx` (lines 237-260)

```typescript
const handleDisconnect = async () => {
    setSetupState(prev => ({ ...prev, isLoading: true }));

    try {
        await disconnectMutation.mutateAsync({ gymId });
        
        // CRITICAL FIX: Verify disconnect by refetching status
        const statusResult = await refetchConnection();
        
        // Check if actually disconnected
        if (statusResult.data?.success && !statusResult.data.data.ready) {
            toast.success("WhatsApp disconnected successfully");
            // Also refetch credentials to ensure they're cleared
            await refetchCredentials();
            setSetupState({
                step: 'credentials',
                isLoading: false,
                isInitializing: false,
            });
        } else {
            // Disconnect reported success but status still shows connected
            throw new Error("Disconnect completed but session may still be active. Please try again.");
        }
    } catch (error: any) {
        console.error('Error disconnecting WhatsApp:', error);
        toast.error(error.message || "Failed to disconnect WhatsApp");
        setSetupState(prev => ({ ...prev, isLoading: false }));
    }
};
```

**Impact:** UI verifies disconnect actually worked before showing success.

### Fix 6: API Client Disconnect Validation ✅
**File:** `src/server/services/whatsapp/whatsappApiClient.ts` (lines 149-175)

```typescript
async disconnect(apiKey: string, clientId: string): Promise<void> {
    return WhatsAppErrorHandler.withErrorHandling(async () => {
        const requestBody = {
            apiKey,
            clientId,
        };

        const response = await this.makeRequest('/disconnect', {
            method: 'POST',
            body: JSON.stringify(requestBody),
        });

        const data = await response.json();
        
        // CRITICAL FIX: Validate disconnect was successful
        this.validateResponse(data);
        
        // Additional validation for disconnect
        if (data.hasOwnProperty('success') && data.success === false) {
            throw new Error(data.message || 'Disconnect failed');
        }
        
        console.log('[DISCONNECT] Successfully disconnected client:', clientId);
    }, { operation: 'disconnect', clientId });
}
```

**Impact:** Disconnect failures are properly detected and reported.

## Testing Checklist

### Test 1: Normal Disconnect Flow ✅
1. Connect WhatsApp by scanning QR code
2. Verify status shows "Connected"
3. Click disconnect button
4. **Expected:** Status immediately shows "Not Connected", credentials cleared from DB

### Test 2: Phone-Side Logout Detection ✅
1. Connect WhatsApp by scanning QR code
2. Verify status shows "Connected"
3. Logout from WhatsApp on phone (unlink device)
4. Refresh status in app
5. **Expected:** Status automatically shows "Not Connected", credentials cleared

### Test 3: Message Send with Dead Session ✅
1. Connect WhatsApp
2. Logout from phone (don't disconnect in app)
3. Try to send a message
4. **Expected:** Clear error message "WhatsApp session has been disconnected", credentials cleared

### Test 4: Disconnect with BaaS Failure ✅
1. Connect WhatsApp
2. Simulate BaaS disconnect failure (network issue)
3. Click disconnect
4. **Expected:** Credentials still cleared locally, UI shows disconnected

### Test 5: Status Check After Disconnect ✅
1. Connect WhatsApp
2. Disconnect properly
3. Check status
4. **Expected:** Shows "Not Connected", no credentials found

## Files Modified

1. `src/server/services/whatsapp/whatsappService.ts` - Core session management fixes
2. `src/server/services/whatsapp/errorHandler.ts` - Better error mapping
3. `src/server/services/whatsapp/whatsappApiClient.ts` - Disconnect validation
4. `src/components/admin/whatsapp/WhatsAppSetupModal.tsx` - Frontend verification

## Summary

All session management issues have been fixed:

✅ Disconnect now always clears credentials
✅ Dead sessions are automatically detected and cleaned up
✅ Messages check status before sending
✅ Phone-side logouts are detected
✅ Clear error messages replace cryptic BaaS errors
✅ Frontend verifies disconnect success

The WhatsApp integration now properly handles all session lifecycle events and provides clear feedback to users.
