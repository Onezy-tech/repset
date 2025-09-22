# WhatsApp API Endpoint Fix

## Issue Identified

The WhatsApp BaaS API client was using incorrect endpoint URLs, causing 404 errors when trying to send messages.

## Log Analysis

From the WhatsApp service logs:
- ❌ **Wrong**: `POST /client/56432b96-f75c-4835-be6f-bb51faeb0200/send 404` (Not Found)
- ✅ **Correct**: `POST /send 200` (Success)

## Endpoint Corrections Made

### 1. Send Message Endpoint
**Before (Incorrect):**
```typescript
const response = await this.makeRequest(`/client/${clientId}/send`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({ number, message }),
});
```

**After (Correct):**
```typescript
const response = await this.makeRequest('/send', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({ clientId, number, message }),
});
```

### 2. Send Bulk Messages Endpoint
**Before (Incorrect):**
```typescript
const response = await this.makeRequest(`/client/${clientId}/send-bulk`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({ messages: bulkMessages }),
});
```

**After (Correct):**
```typescript
const response = await this.makeRequest('/send-bulk', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({ clientId, messages: bulkMessages }),
});
```

### 3. Disconnect Endpoint
**Before (Incorrect):**
```typescript
const response = await this.makeRequest(`/client/${clientId}/disconnect`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${apiKey}` },
});
```

**After (Correct):**
```typescript
const response = await this.makeRequest('/disconnect', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({ clientId }),
});
```

## Key Changes

1. **Simplified Endpoints**: Removed `/client/${clientId}` prefix from URLs
2. **ClientId in Body**: Moved `clientId` from URL path to request body
3. **Consistent Pattern**: All endpoints now follow the same pattern

## API Endpoints Summary

| Operation | Endpoint | Method | Body Parameters |
|-----------|----------|--------|-----------------|
| Send Message | `/send` | POST | `{ clientId, number, message }` |
| Send Bulk | `/send-bulk` | POST | `{ clientId, messages: [...] }` |
| Disconnect | `/disconnect` | POST | `{ clientId }` |
| Get Status | `/status?apiKey=...&clientId=...` | GET | Query params |

## Expected Result

After this fix:
- ✅ Single message sending should work (200 response instead of 404)
- ✅ Bulk message sending should work
- ✅ WhatsApp disconnect should work
- ✅ All operations should hit the correct endpoints

## Files Modified

- `src/server/services/whatsapp/whatsappApiClient.ts`

## Testing

Try sending a WhatsApp message again. The logs should now show:
- `POST /send 200` instead of `POST /client/.../send 404`
- Successful message delivery