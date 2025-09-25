# RepSet Bridge - Complete Troubleshooting Guide

## 🚀 Quick Start (Recommended Method)

**For gym administrators who want a hassle-free installation:**

```powershell
# Enhanced installer with auto-pairing (RECOMMENDED)
irm https://repset.onezy.in/install-bridge.ps1 | iex -PairCode "YOUR-PAIR-CODE"
```

This enhanced installer automatically:
- ✅ Downloads the latest bridge version
- ✅ Configures proper server URL (repset.onezy.in)  
- ✅ Sets up correct Windows service permissions
- ✅ Auto-pairs the bridge with your gym
- ✅ Configures service recovery and auto-start
- ✅ Optimizes device discovery settings

---

## 🎯 Common Issues & Solutions

### Issue 1: "Method Not Allowed" or "405 Error" During Pairing

**Cause:** Bridge trying to connect to wrong server URL  
**Solution:** Use the enhanced installer which automatically configures the correct server.

**Manual Fix:**
```powershell
# Navigate to bridge directory
cd "C:\Program Files\GymDoorBridge"

# Create/edit config.yaml
@"
server_url: https://repset.onezy.in
api_version: v1
heartbeat_interval: 60
"@ | Out-File -FilePath "config.yaml" -Encoding UTF8

# Retry pairing
.\gym-door-bridge.exe pair --pair-code "YOUR-CODE" --config ".\config.yaml"
```

### Issue 2: "Access Denied" or Service Won't Start

**Cause:** Incorrect Windows service permissions  
**Solution:** The enhanced installer fixes this automatically.

**Manual Fix:**
```powershell
# Run as Administrator
# Stop service if running
Stop-Service -Name "GymDoorBridge" -Force

# Remove and reinstall service
sc.exe delete GymDoorBridge
cd "C:\Program Files\GymDoorBridge"
.\gym-door-bridge.exe service install --config ".\config.yaml"

# Set proper permissions
$acl = Get-Acl "C:\Program Files\GymDoorBridge"
$systemSid = [System.Security.Principal.SecurityIdentifier]'S-1-5-18'
$rule = New-Object System.Security.AccessControl.FileSystemAccessRule($systemSid, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow')
$acl.SetAccessRule($rule)
Set-Acl "C:\Program Files\GymDoorBridge" $acl

# Configure service recovery
sc.exe config GymDoorBridge start= auto
sc.exe failure GymDoorBridge reset= 86400 actions= restart/30000/restart/60000
```

### Issue 3: "Device Already Paired" Error

**Cause:** Bridge thinks it's already paired but admin dashboard shows pending  
**Solution:**

```powershell
cd "C:\Program Files\GymDoorBridge"

# Unpair first
.\gym-door-bridge.exe unpair --force

# Then re-pair with new code
.\gym-door-bridge.exe pair --pair-code "NEW-PAIR-CODE" --config ".\config.yaml"
```

### Issue 4: Bridge Installed But Not Appearing in Dashboard

**Diagnostic Steps:**
```powershell
# Check service status
Get-Service -Name "GymDoorBridge"

# Check bridge status
cd "C:\Program Files\GymDoorBridge"
.\gym-door-bridge.exe status --config ".\config.yaml"

# Check logs
Get-Content ".\bridge.log" -Tail 20

# Test connectivity
Test-NetConnection -ComputerName "repset.onezy.in" -Port 443
```

**Common Fixes:**
1. **Firewall blocking:** Add exception for gym-door-bridge.exe
2. **Antivirus interference:** Temporarily disable and retry
3. **Network issues:** Verify internet connection
4. **Wrong pair code:** Get fresh code from admin dashboard

### Issue 5: Service Keeps Stopping/Restarting

**Diagnostic:**
```powershell
# Check Windows Event Viewer
Get-EventLog -LogName Application -Source "*bridge*" -Newest 10

# Check service configuration  
sc.exe query GymDoorBridge
sc.exe qc GymDoorBridge
```

**Solution:**
```powershell
# Usually fixed by enhanced installer, but manual steps:
# 1. Ensure proper permissions (see Issue 2)
# 2. Check config file syntax
# 3. Verify all required files present
dir "C:\Program Files\GymDoorBridge"
```

---

## 🔧 Diagnostic Commands Reference

### Service Management
```powershell
# Check service status
Get-Service -Name "GymDoorBridge"

# Start service
Start-Service -Name "GymDoorBridge"

# Stop service  
Stop-Service -Name "GymDoorBridge"

# Restart service
Restart-Service -Name "GymDoorBridge"

# View service details
Get-Service -Name "GymDoorBridge" | Format-List *
```

### Bridge Commands
```powershell
cd "C:\Program Files\GymDoorBridge"

# Check status and configuration
.\gym-door-bridge.exe status

# View help
.\gym-door-bridge.exe --help

# Pair bridge
.\gym-door-bridge.exe pair --pair-code "YOUR-CODE"

# Unpair bridge
.\gym-door-bridge.exe unpair

# Service management
.\gym-door-bridge.exe service install
.\gym-door-bridge.exe service start
.\gym-door-bridge.exe service stop
.\gym-door-bridge.exe service uninstall
```

### Log Analysis
```powershell
# View recent logs
Get-Content "C:\Program Files\GymDoorBridge\bridge.log" -Tail 50

# Monitor logs in real-time
Get-Content "C:\Program Files\GymDoorBridge\bridge.log" -Wait -Tail 10

# Search for errors
Select-String -Path "C:\Program Files\GymDoorBridge\bridge.log" -Pattern "error|failed|exception"
```

### Network Diagnostics
```powershell
# Test connectivity to RepSet servers
Test-NetConnection -ComputerName "repset.onezy.in" -Port 443

# Check DNS resolution
Resolve-DnsName "repset.onezy.in"

# Test HTTP connectivity
Invoke-WebRequest -Uri "https://repset.onezy.in" -UseBasicParsing
```

---

## 🏥 Emergency Recovery Steps

### Complete Reset (Nuclear Option)
```powershell
# 1. Stop and remove everything
Stop-Service -Name "GymDoorBridge" -Force -ErrorAction SilentlyContinue
sc.exe delete GymDoorBridge

# 2. Clean directory
Remove-Item -Path "C:\Program Files\GymDoorBridge" -Recurse -Force -ErrorAction SilentlyContinue

# 3. Fresh install with enhanced installer
irm https://repset.onezy.in/install-bridge.ps1 | iex -PairCode "YOUR-PAIR-CODE"
```

### Manual Installation (Last Resort)
```powershell
# 1. Create directory
New-Item -Path "C:\Program Files\GymDoorBridge" -ItemType Directory -Force

# 2. Download and extract bridge manually from GitHub
# https://github.com/MAnishSingh13275/repset_bridge/releases/latest

# 3. Create basic config
@"
server_url: https://repset.onezy.in
api_version: v1
heartbeat_interval: 60
"@ | Out-File -FilePath "C:\Program Files\GymDoorBridge\config.yaml" -Encoding UTF8

# 4. Install service
cd "C:\Program Files\GymDoorBridge"
.\gym-door-bridge.exe service install --config ".\config.yaml"

# 5. Pair bridge
.\gym-door-bridge.exe pair --pair-code "YOUR-PAIR-CODE" --config ".\config.yaml"

# 6. Start service
Start-Service -Name "GymDoorBridge"
```

---

## 📞 Getting Help

### Before Contacting Support
Run this diagnostic and include output:
```powershell
Write-Host "=== RepSet Bridge Diagnostic Report ===" -ForegroundColor Cyan
Write-Host "Generated: $(Get-Date)" -ForegroundColor Gray
Write-Host ""

Write-Host "Windows Version:" -ForegroundColor Yellow
Get-ComputerInfo | Select-Object WindowsProductName, WindowsVersion

Write-Host "`nService Status:" -ForegroundColor Yellow
Get-Service -Name "*bridge*" -ErrorAction SilentlyContinue | Format-Table

Write-Host "`nBridge Files:" -ForegroundColor Yellow
if (Test-Path "C:\Program Files\GymDoorBridge") {
    Get-ChildItem "C:\Program Files\GymDoorBridge" | Format-Table Name, Length, LastWriteTime
} else {
    Write-Host "Bridge directory not found"
}

Write-Host "`nNetwork Connectivity:" -ForegroundColor Yellow
Test-NetConnection -ComputerName "repset.onezy.in" -Port 443 | Format-List

Write-Host "`nRecent Logs:" -ForegroundColor Yellow
if (Test-Path "C:\Program Files\GymDoorBridge\bridge.log") {
    Get-Content "C:\Program Files\GymDoorBridge\bridge.log" -Tail 20
} else {
    Write-Host "No log file found"
}

Write-Host "`n=== End Diagnostic Report ===" -ForegroundColor Cyan
```

### Support Channels
- **Admin Dashboard:** Built-in support chat
- **Documentation:** https://repset.onezy.in/docs/bridge
- **Email:** support@repset.onezy.in
- **Priority Support:** Available for Enterprise customers

---

## 💡 Prevention Tips

### Regular Maintenance
1. **Monitor dashboard:** Check bridge status weekly
2. **Keep updated:** Enhanced installer always uses latest version
3. **Log rotation:** Logs auto-rotate, but check disk space monthly
4. **Network stability:** Ensure stable internet connection
5. **Firewall whitelist:** Add gym-door-bridge.exe to exceptions

### Best Practices
- ✅ Use the enhanced installer for all installations
- ✅ Run PowerShell as Administrator during setup
- ✅ Keep pair codes secure and regenerate if compromised
- ✅ Document your bridge configuration
- ✅ Test bridge connection after Windows updates
- ❌ Don't manually edit bridge database files
- ❌ Don't install bridge on shared/public computers
- ❌ Don't ignore Windows security warnings during install

---

## 🔄 Version History & Updates

The bridge auto-updates through the enhanced installer. To check version:
```powershell
cd "C:\Program Files\GymDoorBridge"
.\gym-door-bridge.exe --version
```

To update manually:
```powershell
# Enhanced installer automatically updates
irm https://repset.onezy.in/install-bridge.ps1 | iex -PairCode "YOUR-PAIR-CODE"
```

---

*This guide is automatically updated with each bridge release. Last updated: 2025-01-26*