# WhatsApp Authentication Method Fix

## Issue Identified

The WhatsApp BaaS API expects `apiKey` and `clientId` to be sent in the **request body**, not as query parameters or headers.

## Evidence from Working Test

Your successful test showed the correct format:

**✅ Working Request:**
```json
POST https://whatsapp-baas.onezy.in/send
Content-Type: application/json

{
  "apiKey": "wsa_03e924e438be1277afef4dc559dc0344",
  "clientId": "56432b96-f75c-4835-be6f-bb51faeb0200", 
  "number": "916265410421",
  "message": "jkghjhgjhgjhg"
}
```
**Result:** `200 OK` ✅

## Our Previous (Incorrect) Implementation

**❌ What We Were Doing:**
```json
POST /send?apiKey=wsa_...&clientId=56432b96...
Content-Type: application/json

{
  "number": "916265410421",
  "message": "jkghjhgjhgjhg"
}
```
**Result:** `401 Unauthorized` ❌

## Fix Applied

Updated all WhatsApp API methods to send credentials in the request body:

### 1. Send Message
**Before:**
```typescript
const sendUrl = `/send?apiKey=${apiKey}&clientId=${clientId}`;
const response = await this.makeRequest(sendUrl, {
    method: 'POST',
    body: JSON.stringify({ number, message }),
});
```

**After:**
```typescript
const requestBody = { apiKey, clientId, number, message };
const response = await this.makeRequest('/send', {
    method: 'POST',
    body: JSON.stringify(requestBody),
});
```

### 2. Send Bulk Messages
**Before:**
```typescript
const bulkUrl = `/send-bulk?apiKey=${apiKey}&clientId=${clientId}`;
const response = await this.makeRequest(bulkUrl, {
    method: 'POST',
    body: JSON.stringify({ messages: bulkMessages }),
});
```

**After:**
```typescript
const requestBody = { apiKey, clientId, messages: bulkMessages };
const response = await this.makeRequest('/send-bulk', {
    method: 'POST',
    body: JSON.stringify(requestBody),
});
```

### 3. Disconnect
**Before:**
```typescript
const disconnectUrl = `/disconnect?apiKey=${apiKey}&clientId=${clientId}`;
const response = await this.makeRequest(disconnectUrl, {
    method: 'POST',
});
```

**After:**
```typescript
const requestBody = { apiKey, clientId };
const response = await this.makeRequest('/disconnect', {
    method: 'POST',
    body: JSON.stringify(requestBody),
});
```

## API Endpoint Summary

| Operation | Endpoint | Method | Body Parameters |
|-----------|----------|--------|-----------------|
| Send Message | `/send` | POST | `{ apiKey, clientId, number, message }` |
| Send Bulk | `/send-bulk` | POST | `{ apiKey, clientId, messages: [...] }` |
| Disconnect | `/disconnect` | POST | `{ apiKey, clientId }` |
| Get Status | `/status?apiKey=...&clientId=...` | GET | Query params (unchanged) |

## Expected Result

After this fix, WhatsApp message sending should work correctly:
- ✅ `POST /send 200` (Success instead of 401)
- ✅ Messages will be delivered successfully
- ✅ Bulk messaging will work
- ✅ All operations will use the correct authentication method

## Files Modified

- `src/server/services/whatsapp/whatsappApiClient.ts`

The fix aligns our implementation exactly with your working test case!