# WhatsApp Authentication Fix

## Issue Identified

The WhatsApp API was returning 401 Unauthorized errors because the authentication method was incorrect.

## Log Analysis

From the WhatsApp service logs:
- ❌ **Authentication Error**: `POST /send 401` (Unauthorized)
- ❌ **Root Cause**: `Error: API Key and Client ID required.`
- ✅ **Working Pattern**: `GET /status?apiKey=...&clientId=... 200` (Success)

## Authentication Method Correction

The issue was that different endpoints were using different authentication methods:

### Status Endpoint (Working)
```
GET /status?apiKey=wsa_03e924e438be1277afef4dc559dc0344&clientId=56432b96-f75c-4835-be6f-bb51faeb0200
```
✅ Uses **query parameters** for authentication

### Send Endpoint (Not Working)
```
POST /send
Authorization: Bearer wsa_03e924e438be1277afef4dc559dc0344
Body: { clientId, number, message }
```
❌ Was using **Bearer token** authentication

## Fix Applied

Changed all messaging endpoints to use **query parameters** for authentication, matching the working status endpoint pattern.

### 1. Send Message Endpoint
**Before (Incorrect):**
```typescript
const response = await this.makeRequest('/send', {
    method: 'POST',
    headers: {
        'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
        clientId,
        number,
        message,
    }),
});
```

**After (Correct):**
```typescript
const sendUrl = `/send?apiKey=${encodeURIComponent(apiKey)}&clientId=${encodeURIComponent(clientId)}`;

const response = await this.makeRequest(sendUrl, {
    method: 'POST',
    body: JSON.stringify({
        number,
        message,
    }),
});
```

### 2. Send Bulk Messages Endpoint
**Before (Incorrect):**
```typescript
const response = await this.makeRequest('/send-bulk', {
    method: 'POST',
    headers: {
        'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
        clientId,
        messages: bulkMessages,
    }),
});
```

**After (Correct):**
```typescript
const bulkUrl = `/send-bulk?apiKey=${encodeURIComponent(apiKey)}&clientId=${encodeURIComponent(clientId)}`;

const response = await this.makeRequest(bulkUrl, {
    method: 'POST',
    body: JSON.stringify({
        messages: bulkMessages,
    }),
});
```

### 3. Disconnect Endpoint
**Before (Incorrect):**
```typescript
const response = await this.makeRequest('/disconnect', {
    method: 'POST',
    headers: {
        'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
        clientId,
    }),
});
```

**After (Correct):**
```typescript
const disconnectUrl = `/disconnect?apiKey=${encodeURIComponent(apiKey)}&clientId=${encodeURIComponent(clientId)}`;

const response = await this.makeRequest(disconnectUrl, {
    method: 'POST',
});
```

## Key Changes

1. **Consistent Authentication**: All endpoints now use query parameters for `apiKey` and `clientId`
2. **Removed Bearer Token**: No longer using `Authorization: Bearer` headers
3. **Simplified Body**: Removed `clientId` from request bodies since it's now in the URL
4. **URL Encoding**: Properly encode query parameters to handle special characters

## Expected Result

After this fix:
- ✅ `POST /send?apiKey=...&clientId=... 200` (Success instead of 401)
- ✅ Single message sending should work
- ✅ Bulk message sending should work  
- ✅ WhatsApp disconnect should work

## Files Modified

- `src/server/services/whatsapp/whatsappApiClient.ts`

## Testing

Try sending a WhatsApp message again. The logs should now show:
- `POST /send?apiKey=...&clientId=... 200` instead of `POST /send 401`
- Successful message delivery without authentication errors