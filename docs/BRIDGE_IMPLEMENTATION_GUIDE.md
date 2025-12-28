# Bridge Implementation Guide

## Overview
This guide explains what the biometric bridge (hardware device) needs to send to comply with the API requirements.

## Critical: All Hardware Events Must Include eventId

### Error You're Seeing
```
Invalid hardware event: [ 'Missing or invalid "eventId" field' ]
```

This means the bridge is sending events without the required `eventId` field.

## Required Fields for ALL Hardware Events

Every hardware event sent by the bridge MUST include:

```javascript
{
    type: "ATTENDANCE",           // Required: Event type
    eventId: "evt_67899",         // Required: Unique event identifier
    userId: 101,                  // Required: Biometric ID
    timestamp: "2025-12-28T10:36:00Z",  // Required: ISO 8601 timestamp
    // ... additional event-specific fields
}
```

## Event Examples

### 1. Attendance (Check-In)
```javascript
socket.emit("hardware-event", {
    type: "ATTENDANCE",
    eventId: "evt_" + Date.now() + "_" + Math.random().toString(36).substring(2, 9),
    userId: 101,
    fingerprintId: 5,
    matchScore: 98,
    timestamp: new Date().toISOString()
});
```

### 2. Fingerprint Enrollment Success
```javascript
socket.emit("hardware-event", {
    type: "ENROLLMENT_SUCCESS",  // or "ENROLL_FINGERPRINT_SUCCESS"
    eventId: "evt_" + Date.now() + "_" + Math.random().toString(36).substring(2, 9),
    commandId: "enroll_12345",  // Match the command that triggered this
    userId: 101,
    fingerprintId: 5,
    timestamp: new Date().toISOString()
});
```

### 3. Face Enrollment Success
```javascript
socket.emit("hardware-event", {
    type: "ENROLL_FACE_SUCCESS",
    eventId: "evt_" + Date.now() + "_" + Math.random().toString(36).substring(2, 9),
    commandId: "enroll_12345",
    userId: 101,
    timestamp: new Date().toISOString()
});
```

### 4. Enrollment Failed
```javascript
socket.emit("hardware-event", {
    type: "ENROLLMENT_FAILED",  // or "ENROLL_FINGERPRINT_FAILED"
    eventId: "evt_" + Date.now() + "_" + Math.random().toString(36).substring(2, 9),
    commandId: "enroll_12345",
    userId: 101,
    error: "Fingerprint quality too low",
    errorCode: "QUALITY_ERROR",
    timestamp: new Date().toISOString()
});
```

### 5. Unauthorized Access
```javascript
socket.emit("hardware-event", {
    type: "UNAUTHORIZED_ACCESS",
    eventId: "evt_" + Date.now() + "_" + Math.random().toString(36).substring(2, 9),
    userId: null,  // Unknown user
    fingerprintId: null,
    attemptCount: 3,
    timestamp: new Date().toISOString()
});
```

### 6. Door Unlocked
```javascript
socket.emit("hardware-event", {
    type: "DOOR_UNLOCKED",
    eventId: "evt_" + Date.now() + "_" + Math.random().toString(36).substring(2, 9),
    commandId: "door_12348",  // Match the command that triggered this
    timestamp: new Date().toISOString()
});
```

### 7. Device Status
```javascript
socket.emit("hardware-event", {
    type: "DEVICE_STATUS",
    eventId: "evt_" + Date.now() + "_" + Math.random().toString(36).substring(2, 9),
    commandId: "status_12350",
    status: {
        online: true,
        firmwareVersion: "2.1.5",
        enrolledCount: 45,
        capacity: 1000,
        lastReboot: "2025-12-27T08:00:00Z",
        doorStatus: "LOCKED",
        batteryLevel: 85
    },
    timestamp: new Date().toISOString()
});
```

### 8. Device Error
```javascript
socket.emit("hardware-event", {
    type: "DEVICE_ERROR",
    eventId: "evt_" + Date.now() + "_" + Math.random().toString(36).substring(2, 9),
    error: "Sensor malfunction detected",
    errorCode: "SENSOR_ERROR",
    severity: "HIGH",  // LOW, MEDIUM, HIGH, CRITICAL
    timestamp: new Date().toISOString()
});
```

## EventId Generation

The `eventId` should be:
- **Unique** for each event
- **Consistent format**: `evt_` prefix recommended
- **Trackable**: Used to match responses and prevent duplicates

### Recommended Format:
```javascript
const eventId = `evt_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
```

Example: `evt_1735392000000_abc123xyz`

## Validation Rules

The server will validate:

1. ✅ `eventId` is present and non-empty
2. ✅ `type` is present and valid
3. ✅ `timestamp` is present (ISO 8601 format recommended)
4. ✅ Event-specific required fields (userId for attendance, etc.)

## Server Responses

After sending an event, the bridge will receive:

### Success:
```javascript
socket.on("event-received", (data) => {
    // data: { eventId: "evt_67899", receivedAt: "2025-12-28T10:36:00.456Z" }
});
```

### Error:
```javascript
socket.on("event-error", (data) => {
    // data: { 
    //   eventId: "evt_67899", 
    //   errors: ["Missing or invalid 'eventId' field"],
    //   code: "MISSING_REQUIRED_FIELD"
    // }
});
```

## Command-Event Matching

When responding to commands, include the `commandId` in your event:

1. **Admin sends command:**
```javascript
{
    action: "ENROLL_FINGERPRINT",
    commandId: "cmd_1735392000000_abc123",
    userId: 101
}
```

2. **Bridge receives command** via `cloud-command` event

3. **Bridge processes and sends result:**
```javascript
{
    type: "ENROLLMENT_SUCCESS",
    eventId: "evt_1735392015000_xyz789",
    commandId: "cmd_1735392000000_abc123",  // Match the original command
    userId: 101,
    fingerprintId: 5,
    timestamp: "2025-12-28T10:36:15Z"
}
```

## Heartbeat

Send heartbeat every 30 seconds:

```javascript
setInterval(() => {
    socket.emit("heartbeat");
}, 30000);

socket.on("heartbeat-ack", (data) => {
    console.log("Heartbeat acknowledged:", data.timestamp);
});
```

Bridges that don't send heartbeat for 90 seconds will be disconnected.

## Connection Example

```javascript
const io = require("socket.io-client");

const socket = io("https://your-server.com", {
    auth: {
        gymId: "gym_123",
        secret: "your_admin_secret",
        type: "BRIDGE"
    }
});

socket.on("connect", () => {
    console.log("Connected to server");
});

socket.on("cloud-command", (command) => {
    console.log("Received command:", command);
    
    // Process command...
    
    // Send result with eventId
    socket.emit("hardware-event", {
        type: "ENROLLMENT_SUCCESS",
        eventId: generateEventId(),
        commandId: command.commandId,
        userId: command.userId,
        timestamp: new Date().toISOString()
    });
});

function generateEventId() {
    return `evt_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}
```

## Troubleshooting

### Error: Missing eventId
**Problem:** Bridge is not including `eventId` in events
**Solution:** Add `eventId` field to all hardware events

### Error: Invalid timestamp
**Problem:** Timestamp format is incorrect
**Solution:** Use ISO 8601 format: `new Date().toISOString()`

### Events not received by admin
**Problem:** Bridge not connected or wrong gymId
**Solution:** Check connection status and verify gymId matches

### Duplicate events
**Problem:** Same event sent multiple times
**Solution:** Use unique eventId for each event, implement deduplication

## Testing Checklist

- [ ] All events include `eventId`
- [ ] All events include `type`
- [ ] All events include `timestamp`
- [ ] EventIds are unique
- [ ] CommandIds match when responding to commands
- [ ] Heartbeat sent every 30 seconds
- [ ] Error events include error details
- [ ] Status events include complete status object
- [ ] Connection auth includes correct gymId and secret
