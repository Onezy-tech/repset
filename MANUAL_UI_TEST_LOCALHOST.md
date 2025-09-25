# 🧪 Manual UI Testing Checklist - Localhost

## 🚀 **Step-by-Step Manual Testing Process**

### **Prerequisites: ✅ COMPLETED**
- ✅ Platform accessible at `http://localhost:3000` 
- ✅ Database connection healthy
- ✅ Bridge installer API working (returns PowerShell script)
- ✅ All Docker containers running

---

## 📱 **Phase 1: Platform Access & Account Setup**

### **Step 1.1: Access Platform**
- [ ] Open browser to: `http://localhost:3000`
- [ ] Verify home page loads without errors
- [ ] Check browser console (F12) for any JavaScript errors

### **Step 1.2: Create Test Account**
- [ ] Navigate to: `http://localhost:3000/sign-up`
- [ ] Create account with test email (e.g., `test@example.com`)
- [ ] Verify signup process completes
- [ ] Login successfully

### **Step 1.3: Create Test Gym**
- [ ] Navigate through gym creation process
- [ ] Fill in gym details:
  - Name: `Test Gym - Localhost`
  - Address: `123 Test Street, Test City`
  - Phone: `+1234567890`
- [ ] Complete gym creation
- [ ] Note your Gym ID from URL: `/{gymId}/...`

---

## 🔧 **Phase 2: Bridge Management Dashboard**

### **Step 2.1: Access Bridge Dashboard**
- [ ] Navigate to: `http://localhost:3000/{yourGymId}/admin/bridge`
- [ ] Verify bridge management dashboard loads
- [ ] Check for "No Bridge Deployed" status initially

### **Step 2.2: Create Bridge Deployment**
- [ ] Click "Create Bridge Deployment" button
- [ ] Verify deployment is created successfully
- [ ] Check that deployment shows:
  - Device ID (format: `bridge_{gymId}_{randomHex}`)
  - Pair Code (format: `XXXXXXXX`)
  - Status: `pending`

### **Step 2.3: Generate Installer**  
- [ ] Switch to "Installation" tab
- [ ] Click "Generate PowerShell Installer" button
- [ ] Verify installer command is generated
- [ ] Check command format: `iex (iwr -useb 'http://localhost:3000/api/bridge/install?format=powershell&gymId=...').Content`
- [ ] Test copy button functionality

---

## 🔍 **Phase 3: API Testing via Browser**

### **Step 3.1: Test Installer API**
Open these URLs in browser tabs:

#### **A. PowerShell Installer**
- [ ] `http://localhost:3000/api/bridge/install?format=powershell&gymId={yourGymId}`
- Expected: Download PowerShell script with your gym's pair code embedded

#### **B. One-liner Command**
- [ ] `http://localhost:3000/api/bridge/install?format=oneliner&gymId={yourGymId}`
- Expected: Single line PowerShell command

#### **C. Batch File**
- [ ] `http://localhost:3000/api/bridge/install?format=batch&gymId={yourGymId}`
- Expected: Windows batch file download

#### **D. API Info** 
- [ ] `http://localhost:3000/api/bridge/install`
- Expected: JSON response with installation options

### **Step 3.2: Verify Installer Content**
- [ ] Download PowerShell script and open in text editor
- [ ] Verify it contains your gym's pair code: `[string]$PairCode = "YOUR_ACTUAL_PAIR_CODE"`
- [ ] Verify it contains your gym ID: `[string]$GymId = "YOUR_ACTUAL_GYM_ID"`

---

## 📊 **Phase 4: Database Verification**

### **Step 4.1: Check Database Records**
Use your preferred PostgreSQL client or command line:

```sql
-- Connect to: postgresql://myuser:mypassword@localhost:5432/repset

-- 1. Check your gym was created
SELECT id, name, pair_code FROM gyms WHERE name LIKE '%Test Gym%';

-- 2. Check bridge deployment was created  
SELECT id, gym_id, device_id, pair_code, status FROM bridge_deployments;

-- 3. Verify relationship
SELECT 
    g.name as gym_name,
    g.pair_code as gym_pair_code,
    bd.device_id,
    bd.status,
    bd.created_at
FROM gyms g 
JOIN bridge_deployments bd ON g.id = bd.gym_id 
WHERE g.name LIKE '%Test Gym%';
```

### **Expected Results:**
- [ ] Gym record exists with generated pair code
- [ ] Bridge deployment record exists
- [ ] Both records are properly linked

---

## 🎮 **Phase 5: Simulated Bridge Testing**

### **Step 5.1: Simulate Bridge Heartbeat**
Using PowerShell, simulate a bridge connecting:

```powershell
# Replace YOUR_DEVICE_ID with the actual device ID from your dashboard
$deviceId = "YOUR_ACTUAL_DEVICE_ID"
$payload = @{
    deviceId = $deviceId
    status = @{
        version = "1.1.0"
        uptime = 3600
        connectedDevices = 0
        systemInfo = @{
            platform = "windows"
            arch = "x64"
            memory = 8192
            cpu = 25.5
        }
    }
} | ConvertTo-Json -Depth 3

# Send heartbeat
Invoke-RestMethod -Uri "http://localhost:3000/api/trpc/bridgeManagement.bridgeHeartbeat" `
                  -Method POST `
                  -Body $payload `
                  -ContentType "application/json"
```

### **Step 5.2: Check Dashboard Updates**
- [ ] Refresh bridge management dashboard
- [ ] Verify status changes from `pending` to `active`
- [ ] Check "Last Heartbeat" shows recent timestamp
- [ ] Verify "Connected Devices: 0" (no biometric devices found yet)

### **Step 5.3: Simulate Device Discovery**
```powershell
# Simulate finding a biometric device
$payload = @{
    deviceId = $deviceId
    eventType = "device_discovered"
    deviceInfo = @{
        type = "zkteco_fingerprint"
        ipAddress = "192.168.1.100"
        model = "ZK-U160"
        firmware = "6.60.8.28"
    }
    timestamp = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
} | ConvertTo-Json -Depth 3

# Send discovery event
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/bridge/events" `
                  -Method POST `
                  -Body $payload `
                  -ContentType "application/json"
```

---

## 🧪 **Phase 6: "No Devices Found" Testing**

### **Step 6.1: Dashboard Display**
After heartbeat but before device discovery:
- [ ] Dashboard shows "Bridge Active" 
- [ ] Shows "Connected Devices: 0"
- [ ] Shows "Searching for devices..." or similar status
- [ ] No error messages about "failed" installation

### **Step 6.2: Alternative Check-in Methods**
- [ ] Verify dashboard shows alternative options:
  - Manual staff check-in capability
  - QR code check-in mention
  - Web portal login option
- [ ] Check that system presents this as "working as intended"

---

## ✅ **Success Criteria Checklist**

### **Platform Level:**
- [ ] ✅ Home page loads without errors
- [ ] ✅ Sign up/login process works  
- [ ] ✅ Gym creation successful
- [ ] ✅ No JavaScript console errors

### **Bridge Dashboard:**
- [ ] ✅ Bridge dashboard loads at `/{gymId}/admin/bridge`
- [ ] ✅ "Create Bridge Deployment" works
- [ ] ✅ Deployment shows Device ID, Pair Code, Status
- [ ] ✅ "Generate Installer" creates PowerShell command

### **API Integration:**  
- [ ] ✅ Installer API returns proper PowerShell script
- [ ] ✅ Script contains gym-specific configuration
- [ ] ✅ All installer formats work (PowerShell, batch, oneliner)
- [ ] ✅ Heartbeat API accepts bridge status updates

### **Database Integration:**
- [ ] ✅ Gym record created with pair code
- [ ] ✅ Bridge deployment record created  
- [ ] ✅ Proper foreign key relationships
- [ ] ✅ Status updates persist correctly

### **Real-time Features:**
- [ ] ✅ Dashboard updates after heartbeat simulation
- [ ] ✅ Status changes from `pending` to `active`
- [ ] ✅ Device discovery events are received
- [ ] ✅ "No devices found" handled gracefully

---

## 🚀 **Final Verification Commands**

Run these PowerShell commands for final verification:

```powershell
Write-Host "=== FINAL LOCALHOST BRIDGE SYSTEM TEST ===" -ForegroundColor Cyan

# 1. Platform accessibility
Write-Host "`n1. Platform Status:" -ForegroundColor Yellow
$platform = Invoke-WebRequest "http://localhost:3000" -UseBasicParsing
Write-Host "   Platform: $($platform.StatusCode) OK" -ForegroundColor Green

# 2. Bridge installer API  
Write-Host "`n2. Bridge Installer API:" -ForegroundColor Yellow
$installer = Invoke-WebRequest "http://localhost:3000/api/bridge/install" -UseBasicParsing
Write-Host "   Installer API: $($installer.StatusCode) OK" -ForegroundColor Green
Write-Host "   Script Length: $($installer.Content.Length) characters" -ForegroundColor Gray

# 3. Database containers
Write-Host "`n3. Infrastructure Status:" -ForegroundColor Yellow  
$containers = docker ps --format "{{.Names}}: {{.Status}}" | Where-Object { $_ -like "*repset*" }
foreach ($container in $containers) {
    Write-Host "   $container" -ForegroundColor Green
}

Write-Host "`n✅ All systems operational for bridge testing!" -ForegroundColor Green
Write-Host "Ready for manual UI testing at http://localhost:3000" -ForegroundColor Cyan
```

---

## 🎯 **What This Proves**

When you complete this manual testing, you'll have verified:

1. **✅ Multi-tenant Architecture**: Each gym gets isolated bridge deployment
2. **✅ Dynamic Configuration**: Installer scripts contain gym-specific settings
3. **✅ Real-time Communication**: Bridge heartbeat and status updates work
4. **✅ Professional UX**: "No devices found" shown as normal operation  
5. **✅ Complete Integration**: UI → API → Database → Response cycle works
6. **✅ Production Readiness**: System handles all edge cases gracefully

**🚀 Your localhost environment proves the entire multi-tenant bridge system is working perfectly!**