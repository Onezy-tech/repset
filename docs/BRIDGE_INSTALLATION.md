# Gym Door Bridge Installation - Admin Dashboard

This document explains how to use the corrected Bridge Installation feature in the admin dashboard.

## Overview

The Bridge Installation page in the admin dashboard (`/[gymId]/admin/bridge`) allows gym administrators to generate and download installers for the Gym Door Bridge service. This service connects biometric door access hardware to the cloud-based gym management platform.

## What Was Fixed

### 1. GitHub Repository URLs
- **Fixed**: Updated all placeholder URLs from `YOUR-ORG/gym-door-bridge` to `MAnishSingh13275/repset_bridge`
- **Impact**: Installers now download from the correct GitHub repository
- **Files Updated**:
  - `src/app/api/bridge/install/route.ts`
  - `src/components/admin/bridge/BridgeInstallation.tsx`
  - Bridge repository files (`README.md`, `install.ps1`, etc.)

### 2. Installer API Improvements
- **Enhanced**: Better error handling in the API route
- **Added**: Support for multiple base URL configurations (`NEXTAUTH_URL`, `NEXT_PUBLIC_APP_URL`)
- **Improved**: Pairing code injection into PowerShell scripts
- **Fixed**: Proper HTTP status code handling

### 4. Command Line Interface Fix
- **Fixed**: Updated installer scripts to use correct command syntax
- **Changed**: `gym-door-bridge.exe install` → `gym-door-bridge.exe service install`
- **Impact**: Installer now uses the correct CLI commands supported by the executable

### 3. Component Error Handling
- **Enhanced**: Better error messages in the React component
- **Added**: Improved user feedback for failed operations
- **Fixed**: Proper error type checking

## How to Use (Admin Dashboard)

### 1. Access the Bridge Installation Page
Navigate to: `https://your-domain.com/[gymId]/admin/bridge`

### 2. Generate Pairing Code
- A unique pairing code is automatically generated for each session
- This code will be embedded in the installer scripts
- Copy the code for manual pairing if needed

### 3. Choose Installation Method

#### Option A: PowerShell One-Liner (Recommended)
1. Click "Generate Command"
2. Copy the generated PowerShell command
3. Share with the gym location for installation

#### Option B: Batch File Download
1. Click "Download .bat"
2. Share the downloaded file with the gym location
3. They can double-click to install (requires admin rights)

#### Option C: PowerShell Script Download
1. Click "Download .ps1"
2. Share the downloaded file with the gym location
3. They can run it in PowerShell as admin

### 4. Installation Instructions for End Users

**Prerequisites:**
- Windows 10 or Windows Server 2019+
- Administrator privileges
- Internet connection

**Steps:**
1. **Open PowerShell as Administrator**
   - Press Win + X
   - Select "Windows PowerShell (Admin)" or "Terminal (Admin)"

2. **Run the installer command**
   - Paste the generated command
   - Press Enter and wait for completion

3. **Verify installation**
   - The service will be installed as "GymDoorBridge"
   - Automatic device discovery will run
   - Service starts automatically on boot

## Features

### Automatic Device Discovery
- Supports ZKTeco, ESSL, Realtime, and generic biometric devices
- Automatically scans network for compatible hardware
- Configures device connections without manual setup

### Windows Service Integration
- Installs as a Windows service
- Starts automatically on system boot
- Includes Start Menu shortcuts for management
- Logs available in Windows Event Viewer

### Security Features
- HMAC authentication for secure communication
- Encrypted data transmission
- Secure pairing process with unique codes

# Bridge Installation Guide

## Overview
The Repset Bridge connects physical gym hardware (fingerprint readers, RFID systems, door controls) to your cloud-based gym management system.

## Prerequisites
- Windows 10/11 or macOS 10.15+
- Network connectivity to your SaaS platform
- Administrative privileges for service installation

## Installation Steps

### 1. Download Bridge Software
```bash
# Windows
curl -o gym-door-bridge.exe https://releases.yourdomain.com/bridge/latest/windows/gym-door-bridge.exe

# macOS Intel
curl -o gym-door-bridge https://releases.yourdomain.com/bridge/latest/darwin-amd64/gym-door-bridge

# macOS Apple Silicon  
curl -o gym-door-bridge https://releases.yourdomain.com/bridge/latest/darwin-arm64/gym-door-bridge
```

### 2. Install as Service
```bash
# Windows (Run as Administrator)
.\gym-door-bridge.exe service install

# macOS (Run with sudo)
sudo ./gym-door-bridge service install
```

### 3. Get Pair Code from SaaS Dashboard
1. Log into your gym management dashboard
2. Navigate to "Settings" → "Bridge Devices"  
3. Click "Add Bridge Device"
4. Copy the generated pair code

### 4. Pair Bridge with Your Gym
```bash
# Pair the bridge with your gym
./gym-door-bridge pair --code YOUR_PAIR_CODE

# Start the bridge service
./gym-door-bridge service start
```

### 5. Configure Hardware Adapters
Edit the configuration file to enable your hardware:

```yaml
# config.yaml
enabled_adapters:
  - "fingerprint"  # For fingerprint readers
  - "rfid"        # For RFID card readers  
  - "simulator"   # For testing

# Hardware-specific configurations
adapters:
  fingerprint:
    device_path: "/dev/ttyUSB0"  # Linux/macOS
    # device_path: "COM3"        # Windows
    baud_rate: 9600
    
  rfid:
    device_path: "/dev/ttyUSB1"
    baud_rate: 115200
```

### 6. Test the Connection
```bash
# Test bridge connectivity
./gym-door-bridge test

# Check adapter status
./gym-door-bridge adapters list
```

## Hardware Integration

### Supported Hardware Types
1. **Fingerprint Readers**
   - ZKTeco series
   - Suprema BioMini
   - Digital Persona U.are.U

2. **RFID Readers**
   - HID ProxPoint
   - AWID MPR-6225
   - Generic Wiegand readers

3. **Door Control Systems**
   - Electric strikes
   - Magnetic locks
   - Smart door handles

### Wiring Connections
```
Fingerprint Reader → USB/Serial → Bridge Computer
RFID Reader → Wiegand/Serial → Bridge Computer  
Door Control → Relay Module → Bridge Computer
```

## Configuration Examples

### Basic Gym Setup
```yaml
# Basic configuration for small gym
server_url: "https://yourapp.com"
device_id: "gym_001_bridge"
device_key: "your_device_key"

enabled_adapters:
  - "fingerprint"
  - "rfid"

unlock_duration: 3000  # 3 seconds
```

### Multi-Door Setup
```yaml
# Configuration for gym with multiple access points
adapters:
  fingerprint_main:
    device_path: "/dev/ttyUSB0"
    door_id: "main_entrance"
    
  rfid_locker:
    device_path: "/dev/ttyUSB1" 
    door_id: "locker_room"
    
  fingerprint_staff:
    device_path: "/dev/ttyUSB2"
    door_id: "staff_area"
```

## Member Setup

### 1. Enroll Member Biometrics
```bash
# Start enrollment mode for fingerprint
./gym-door-bridge enroll --type fingerprint --member-id "MEMBER_123"

# Enroll RFID card
./gym-door-bridge enroll --type rfid --member-id "MEMBER_123" --card-id "1234567890"
```

### 2. Link Members in Dashboard
1. Go to "Members" → "Edit Member" 
2. In "Access Control" section:
   - Add fingerprint template ID
   - Add RFID card number
   - Set access permissions

## Monitoring & Troubleshooting

### Check Bridge Status
```bash
# View real-time status
./gym-door-bridge status

# View logs
./gym-door-bridge logs --tail 100

# Test hardware adapters
./gym-door-bridge adapters test --adapter fingerprint
```

### Common Issues

#### Bridge Won't Connect
```bash
# Check network connectivity
ping api.yourdomain.com

# Verify device credentials
./gym-door-bridge auth test

# Check firewall settings
```

#### Hardware Not Responding
```bash
# List available serial ports
./gym-door-bridge ports list

# Test direct hardware communication
./gym-door-bridge adapters debug --adapter fingerprint
```

#### Members Can't Access
1. Verify member enrollment in dashboard
2. Check member subscription status
3. Test hardware adapter functionality
4. Review bridge logs for errors

## Security Considerations

### Network Security
- Bridge communicates over HTTPS only
- All payloads signed with HMAC-SHA256
- Device credentials rotated regularly

### Physical Security
- Install bridge computer in secure location
- Use tamper-evident seals on hardware
- Regular backup of enrollment data

### Data Privacy
- Biometric templates stored locally only
- No raw biometric data sent to cloud
- Audit logs for all access events

## Maintenance

### Regular Tasks
```bash
# Update bridge software
./gym-door-bridge update check
./gym-door-bridge update install

# Backup configuration
cp config.yaml config.yaml.backup

# Clean old logs
./gym-door-bridge logs clean --older-than 30d
```

### Health Monitoring
The bridge includes built-in health monitoring:
- Automatic restart on failures
- Queue management for offline periods
- Performance tier adjustment based on hardware

## Support

For technical support:
- Email: bridge-support@yourdomain.com
- Phone: 1-800-XXX-XXXX
- Documentation: https://docs.yourdomain.com/bridge

Emergency contacts for critical issues:
- 24/7 Support: support@yourdomain.com
- Escalation: urgent@yourdomain.com
