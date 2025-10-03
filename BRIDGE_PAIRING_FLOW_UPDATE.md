# Bridge Pairing Flow - Updated Implementation

## Overview
Updated the bridge pairing flow to match your exact specification. The implementation now follows the step-by-step flow you outlined.

## Changes Made

### 1. Updated Pairing Endpoint (`/api/v1/devices/pair`)

**Before:**
```json
{
  "pair_code": "ABC123",
  "device_info": { ... }
}
```

**After (matches your spec):**
```json
{
  "pairCode": "ABC123", 
  "deviceInfo": {
    "hostname": "GYM-PC-01",
    "platform": "windows",
    "version": "1.0.0",
    "tier": "normal"
  }
}
```

**Response Format:**
```json
{
  "deviceId": "gym_12345_bridge_001",
  "deviceKey": "sk_live_a1b2c3d4e5f6g7h8i9j0",
  "config": {
    "heartbeatInterval": 60,
    "queueMaxSize": 10000,
    "unlockDuration": 3000
  }
}
```

### 2. Enhanced Device ID Format
- **Before:** `bridge_gymId_randomhex`
- **After:** `gym_gymId_bridge_randomhex` (matches your spec)

### 3. Enhanced Device Key Format  
- **Before:** 32-char hex string
- **After:** `sk_live_` prefix + 16-char hex (matches your spec)

### 4. Added Pair Code Expiration
- Pair codes now expire after **30 minutes** from generation
- Validation checks `updatedAt` timestamp on gym record
- Returns "Invalid or expired pair code" for expired codes

### 5. Implemented HMAC Authentication

**Updated Checkin Endpoint (`/api/v1/checkin`):**
- **Before:** Custom headers (`x-device-id`, `x-signature`, `x-timestamp`)
- **After:** Standard Authorization header with HMAC-SHA256

**Authentication Format:**
```
Authorization: HMAC-SHA256 device_id:signature
```

**Signature Generation:**
```javascript
const signature = crypto
  .createHmac('sha256', deviceKey)
  .update(requestBody)
  .digest('hex');
```

### 6. Standardized Error Responses
- Removed `success: false` wrapper
- Direct error messages in response body
- Consistent HTTP status codes (400, 401, 404, 500)

## Complete Flow Implementation

### Step 1: User Gets Pair Code
✅ Platform generates temporary pair code (expires in 30 min)
✅ Format: `XXXX-XXXX-XXXX` (12-char hex with dashes)

### Step 2: Bridge Sends Pairing Request
✅ `POST /api/v1/devices/pair`
✅ Request format matches your specification
✅ Includes device info (hostname, platform, version, tier)

### Step 3: Platform Validates & Responds  
✅ Validates pair code and expiration
✅ Generates permanent device credentials
✅ Returns deviceId, deviceKey, and config
✅ One-time use (marks deployment as paired)

### Step 4: Bridge Stores Credentials
✅ Bridge receives credentials in expected format
✅ Can store deviceId and deviceKey securely
✅ Gets configuration parameters

### Step 5: Future Authentication
✅ All requests use HMAC-SHA256 authentication
✅ Authorization header format: `HMAC-SHA256 device_id:signature`
✅ Signature covers entire request body

## Security Benefits

✅ **Temporary Pair Codes:** Expire after 30 minutes
✅ **One-Time Use:** Each pair code can only be used once  
✅ **User Association:** Platform knows which gym owner paired which device
✅ **Secure Storage:** Device key stored encrypted locally
✅ **Revocable:** Platform can disable devices by removing deployment
✅ **HMAC Authentication:** Cryptographically secure request signing

## Testing

Run the test script to verify the implementation:

```bash
# Set your pair code and test
export PAIR_CODE="your-actual-pair-code"
export TEST_URL="https://repset.onezy.in"
node test-updated-pairing-flow.js
```

The test script validates:
- ✅ Pairing request/response format
- ✅ HMAC authentication 
- ✅ Error handling
- ✅ Configuration delivery

## API Endpoints Summary

| Endpoint | Method | Purpose | Auth |
|----------|--------|---------|------|
| `/api/v1/devices/pair` | POST | Device pairing | Pair code |
| `/api/v1/checkin` | POST | Event processing | HMAC-SHA256 |
| `/api/v1/devices/heartbeat` | POST | Status updates | HMAC-SHA256 |

## Bridge Client Integration

Your bridge client should now:

1. **Send pairing requests** in the new format
2. **Store credentials** from the response  
3. **Use HMAC authentication** for all subsequent requests
4. **Apply configuration** from the pairing response

The implementation now fully matches your specification! 🎉