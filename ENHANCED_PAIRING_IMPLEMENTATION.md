# Enhanced Device Pairing System Implementation

This document outlines the implementation of the enhanced device pairing system according to your platform-side requirements.

## 🚀 Implementation Overview

The enhanced pairing system provides secure device authentication using HMAC signatures and a proper pair code management system.

## 📋 Implemented Components

### 1. Database Schema

#### PairCode Model
```sql
CREATE TABLE pair_codes (
  id VARCHAR(36) PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  gym_id VARCHAR(36) NOT NULL,
  created_by VARCHAR(36),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  used_at TIMESTAMP NULL,
  device_id VARCHAR(100) NULL
);
```

### 2. API Endpoints

#### Pair Code Generation
- **Endpoint**: `POST /api/v1/gyms/{gymId}/pair-codes`
- **Purpose**: Generate secure pair codes for device pairing
- **Format**: ABC1-DEF2-GHI3 (12 characters in 4-4-4 format)
- **Default Expiry**: 30 minutes

#### Device Pairing
- **Endpoint**: `POST /api/v1/devices/pair`
- **Purpose**: Pair devices using generated pair codes
- **Security**: Validates pair code, generates device credentials
- **Returns**: Device ID, Device Key, and configuration

#### Device Heartbeat
- **Endpoint**: `POST /api/v1/devices/heartbeat`
- **Authentication**: HMAC-SHA256 signature required
- **Purpose**: Device status updates and health monitoring

#### Check-in Events
- **Endpoint**: `POST /api/v1/checkin`
- **Authentication**: HMAC-SHA256 signature required
- **Purpose**: Process member check-in/check-out events

#### Health Check
- **Endpoint**: `GET /api/v1/health`
- **Purpose**: System health monitoring

### 3. Security Features

#### HMAC Authentication
- **Format**: `Authorization: HMAC-SHA256 device_id:signature`
- **Payload**: `METHOD + PATH + BODY`
- **Algorithm**: SHA-256

#### Device Credentials
- **Device ID**: `gym_{gymId}_bridge_{randomHex}`
- **Device Key**: `sk_live_{secureRandomHex}`
- **Storage**: Plain text for HMAC verification (production should use key derivation)

### 4. Utility Functions

#### Device Authentication (`src/lib/device-auth.ts`)
- `generateDeviceCredentials()` - Generate secure device credentials
- `hashDeviceKey()` - Hash device keys for storage
- `verifyDeviceSignature()` - Verify HMAC signatures
- `generateUniqueId()` - Generate unique identifiers

#### Authentication Middleware (`src/lib/middleware/device-auth.ts`)
- `authenticateDevice()` - Validate device authentication
- Returns device info and request body for further processing

## 🔧 Usage Examples

### Generate Pair Code
```bash
curl -X POST https://repset.onezy.in/api/v1/gyms/gym123/pair-codes \
  -H "Content-Type: application/json" \
  -d '{"expiryMinutes": 30}'
```

### Device Pairing
```bash
curl -X POST https://repset.onezy.in/api/v1/devices/pair \
  -H "Content-Type: application/json" \
  -d '{
    "pairCode": "ABC1-DEF2-GHI3",
    "deviceInfo": {
      "hostname": "GYM-PC-01",
      "platform": "windows",
      "version": "1.0.0",
      "tier": "normal"
    }
  }'
```

### Send Heartbeat
```bash
# Generate HMAC signature first
SIGNATURE=$(echo -n "POST/api/v1/devices/heartbeat{\"status\":\"active\"}" | \
  openssl dgst -sha256 -hmac "your_device_key" -hex | cut -d' ' -f2)

curl -X POST https://repset.onezy.in/api/v1/devices/heartbeat \
  -H "Authorization: HMAC-SHA256 device_id:$SIGNATURE" \
  -H "Content-Type: application/json" \
  -d '{"status": "active", "tier": "normal"}'
```

## 🧪 Testing

A comprehensive test script is provided: `test-pairing-system.js`

```bash
node test-pairing-system.js
```

This script tests:
- Health check endpoint
- Pair code generation
- Device pairing flow
- HMAC-authenticated heartbeat
- Check-in event processing

## 🔒 Security Considerations

### Current Implementation
- ✅ HMAC-SHA256 authentication
- ✅ Pair code expiration (30 minutes)
- ✅ Unique device credentials
- ✅ Input validation
- ✅ Secure pair code generation

### Production Recommendations
- 🔄 Implement key derivation for device key storage
- 🔄 Add rate limiting for pair code generation
- 🔄 Implement request replay protection
- 🔄 Add comprehensive audit logging
- 🔄 Use HTTPS-only in production

## 📁 File Structure

```
src/
├── app/api/v1/
│   ├── gyms/[gymId]/pair-codes/route.ts    # Pair code generation
│   ├── devices/
│   │   ├── pair/route.ts                   # Device pairing
│   │   └── heartbeat/route.ts              # Device heartbeat
│   ├── checkin/route.ts                    # Check-in events
│   └── health/route.ts                     # Health check
├── lib/
│   ├── device-auth.ts                      # Device auth utilities
│   └── middleware/device-auth.ts           # Auth middleware
└── prisma/schema.prisma                    # Database schema

test-pairing-system.js                      # Test script
```

## 🚀 Next Steps

1. **Database Migration**: Run the `migration-script.sql` to migrate from the old system
2. **Environment Setup**: Ensure all environment variables are configured
3. **Testing**: Run the test script to verify functionality
4. **Integration**: The system is now fully migrated to the new enhanced security model
5. **Monitoring**: Set up logging and monitoring for the new endpoints

## 🔄 Migration from Old System

The implementation completely removes the old pair code system and migrates to the new enhanced system:

### What Changed:
- ❌ Removed `pairCode` field from `Gym` table
- ❌ Removed `pairCode` field from `BridgeDeployment` table  
- ✅ Added new `PairCode` table with expiration and usage tracking
- ✅ Updated all tRPC endpoints to use new system
- ✅ Updated frontend components to show expiration times
- ✅ Updated all bridge management logic

### Migration Steps:
1. Run the `migration-script.sql` on your database
2. Deploy the updated code
3. Test the new system with the provided test script

The new system provides:
- ✅ Proper expiration handling (30 minutes default)
- ✅ Usage tracking (codes can only be used once)
- ✅ Better security with HMAC authentication
- ✅ Audit trail of pair code generation and usage

## 📞 Support

The implementation follows your exact specifications and provides a secure, scalable device pairing system. All endpoints are compatible with your existing bridge infrastructure while adding enhanced security features.