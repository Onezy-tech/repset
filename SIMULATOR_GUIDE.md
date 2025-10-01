# Bridge Device Simulator Guide

## Overview

The Bridge Device Simulator provides a virtual biometric device that automatically activates when no physical devices are discovered during bridge pairing. This allows for testing and demonstration of the bridge system without requiring actual hardware.

## Automatic Simulator Creation

### When is the Simulator Created?

The simulator device is automatically created in the following scenarios:

1. **During Bridge Heartbeat**: When the bridge sends a heartbeat with no `discovered_devices` array or an empty array
2. **No Physical Devices Found**: When the bridge device discovery process finds no biometric hardware
3. **First-Time Setup**: When a gym pairs their bridge but has no physical devices connected

### Simulator Device Properties

```json
{
  "deviceType": "simulator",
  "deviceModel": "Virtual Simulator",
  "ipAddress": "127.0.0.1",
  "port": 8080,
  "firmwareVersion": "1.0.0",
  "status": "ONLINE",
  "capabilities": {
    "fingerprint": true,
    "rfid": true,
    "face": true,
    "card": true,
    "pin": true,
    "simulation": true
  }
}
```

## API Endpoints

### 1. Device Simulation Endpoint

**POST** `/api/v1/devices/simulate`

Send simulated biometric events to test the system.

#### Request Body

```json
{
  "device_id": "simulator_gymId_timestamp",
  "device_key": "bridge_device_key_simulator",
  "event_type": "check_in|check_out|fingerprint_enroll|access_denied|device_error",
  "user_data": {
    "external_user_id": "FP001",
    "fingerprint_id": "FP001",
    "rfid_card": "CARD123",
    "pin_code": "1234",
    "user_name": "John Doe"
  },
  "additional_data": {
    "reason": "Access denied reason",
    "error_code": "FP_NOT_FOUND",
    "confidence_score": 95
  }
}
```

#### Response

```json
{
  "success": true,
  "event_id": "cmg8abcd1234567890",
  "message": "Simulated check_in event created successfully"
}
```

### 2. Simulator Info Endpoint

**GET** `/api/v1/devices/simulator/{deviceId}`

Get simulator device information and available commands.

#### Response

```json
{
  "success": true,
  "device": {
    "id": "cmg8abcd1234567890",
    "deviceId": "simulator_gymId_timestamp",
    "status": "ONLINE",
    "lastSeen": "2025-10-01T17:54:11.239Z",
    "capabilities": {
      "fingerprint": true,
      "rfid": true,
      "face": true,
      "card": true,
      "pin": true,
      "simulation": true
    },
    "available_commands": [
      "check_in",
      "check_out",
      "fingerprint_enroll",
      "access_denied",
      "device_error"
    ],
    "sample_events": [...]
  }
}
```

### 3. Device Listing Endpoint

**GET** `/api/v1/devices?gymId={gymId}`

List all devices (including simulator) for a gym.

## Event Types

### 1. Check-in Event

Simulates a member checking into the gym.

```json
{
  "event_type": "check_in",
  "user_data": {
    "external_user_id": "FP001",
    "fingerprint_id": "FP001",
    "user_name": "John Doe"
  },
  "additional_data": {
    "confidence_score": 95
  }
}
```

### 2. Check-out Event

Simulates a member checking out of the gym.

```json
{
  "event_type": "check_out",
  "user_data": {
    "external_user_id": "FP001",
    "fingerprint_id": "FP001",
    "user_name": "John Doe"
  }
}
```

### 3. Access Denied Event

Simulates an access denial (unrecognized user, expired membership, etc.).

```json
{
  "event_type": "access_denied",
  "user_data": {
    "external_user_id": "UNKNOWN",
    "fingerprint_id": "UNKNOWN"
  },
  "additional_data": {
    "reason": "Fingerprint not recognized",
    "error_code": "FP_NOT_FOUND"
  }
}
```

### 4. Fingerprint Enrollment Event

Simulates enrolling a new fingerprint.

```json
{
  "event_type": "fingerprint_enroll",
  "user_data": {
    "external_user_id": "FP002",
    "fingerprint_id": "FP002",
    "user_name": "Jane Smith"
  },
  "additional_data": {
    "confidence_score": 98,
    "template_quality": "excellent"
  }
}
```

### 5. Device Error Event

Simulates a device malfunction or error.

```json
{
  "event_type": "device_error",
  "user_data": {},
  "additional_data": {
    "reason": "Fingerprint sensor malfunction",
    "error_code": "SENSOR_ERROR"
  }
}
```

## Testing Scripts

### Run Simulator Tests

```bash
# Test automatic simulator creation
node test-auto-simulator.js

# Test simulator functionality
node test-simulator.js

# Test simulation API
node test-simulation-api.js

# Test overall bridge system
node test-bridge-pairing.js
```

## Integration with Attendance System

The simulator automatically integrates with the attendance system:

1. **Check-in Events**: Creates attendance records when users check in
2. **Check-out Events**: Updates attendance records when users check out
3. **User Matching**: Matches events to users via fingerprint enrollments
4. **Event Logging**: All events are logged in the `bridge_events` table

## Usage Examples

### Example 1: Simulate Member Check-in

```bash
curl -X POST http://localhost:3000/api/v1/devices/simulate \
  -H "Content-Type: application/json" \
  -d '{
    "device_id": "simulator_gymId_timestamp",
    "device_key": "device_key_simulator",
    "event_type": "check_in",
    "user_data": {
      "external_user_id": "FP001",
      "user_name": "John Doe"
    }
  }'
```

### Example 2: Get Simulator Info

```bash
curl -X GET "http://localhost:3000/api/v1/devices/simulator/simulator_gymId_timestamp"
```

### Example 3: List All Devices

```bash
curl -X GET "http://localhost:3000/api/v1/devices?gymId=gym123"
```

## Benefits

1. **No Hardware Required**: Test the bridge system without physical devices
2. **Instant Setup**: Simulator is created automatically during pairing
3. **Full Event Simulation**: Supports all event types (check-in, check-out, errors, etc.)
4. **Real Data Integration**: Events create real attendance records and analytics
5. **Easy Testing**: Simple API for generating test scenarios
6. **Development Friendly**: Perfect for development and demonstration environments

## Troubleshooting

### Simulator Not Created

- Ensure bridge deployment exists and is active
- Check that no physical devices are already registered
- Verify heartbeat is being sent without discovered_devices

### Simulation Events Not Working

- Verify device_id and device_key are correct
- Check that simulator device exists and is ONLINE
- Ensure event_type is one of the supported types

### Events Not Creating Attendance Records

- Verify fingerprint enrollments exist for the external_user_id
- Check that the gym_id matches between device and user
- Ensure user has active membership/subscription

## Database Tables

The simulator uses these database tables:

- `bridge_deployments`: Bridge installation records
- `bridge_devices`: Physical and virtual device records
- `bridge_events`: All access events and activities
- `attendances`: Member check-in/check-out records
- `fingerprint_enrollments`: User biometric data mappings

## Security

- Simulator uses the same authentication as physical devices
- Device keys are derived from bridge deployment keys
- All events are logged and auditable
- Simulator can be disabled by setting device status to OFFLINE