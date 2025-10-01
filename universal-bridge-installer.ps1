# Universal RepSet Bridge Installer - FIXED VERSION
# Downloads and runs the working installer
# Can be hosted on GitHub or any web server

param(
    [string]$PairCode = "",
    [switch]$Silent = $false,
    [switch]$NoStart = $false,
    [string]$GymId = ""
)

# Fixed version that downloads working installer
$INSTALLER_VERSION = "3.0.0"

# Color functions (ASCII only)
function Write-Success { param([string]$Message) Write-Host "  [OK] $Message" -ForegroundColor Green }
function Write-Error { param([string]$Message) Write-Host "  [ERROR] $Message" -ForegroundColor Red }
function Write-Warning { param([string]$Message) Write-Host "  [WARNING] $Message" -ForegroundColor Yellow }
function Write-Info { param([string]$Message) Write-Host "  [INFO] $Message" -ForegroundColor Cyan }
function Write-Step { param([string]$Step, [string]$Message) Write-Host "[$Step] $Message..." -ForegroundColor White }

# Banner with enhanced messaging
if (-not $Silent) {
    Clear-Host
    Write-Host @"

  ================================================================
  |                                                              |
  |              UNIVERSAL BRIDGE WEB INSTALLER                 |
  |                                                              |
  |          Downloads and runs the working installer           |
  |                                                              |
  ================================================================

  Version: $INSTALLER_VERSION (Fixed - No Unicode Issues)
  Source: GitHub Release

"@ -ForegroundColor Cyan
}

try {
    # Check administrator privileges
    Write-Step "1/3" "Checking administrator privileges"
    $currentUser = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($currentUser)
    
    if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
        Write-Error "Administrator privileges required!"
        Write-Info "Please run PowerShell as Administrator and try again"
        if (-not $Silent) { Read-Host "Press Enter to exit" }
        exit 1
    }
    Write-Success "Administrator privileges confirmed"

    # Download installer with fallback strategy
    Write-Step "2/3" "Downloading RepSet installer"
    $TempDir = Join-Path $env:TEMP "RepSetBridge-$(Get-Random)"
    New-Item -ItemType Directory -Path $TempDir -Force | Out-Null
    
    $InstallerPath = "$TempDir\repset-installer.ps1"
    $downloadSuccess = $false
    
    # Try RepSet platform first
    $PlatformUrl = "https://repset.onezy.in/downloads/repset-bridge-installer.ps1"
    try {
        Write-Info "Trying RepSet platform..."
        Invoke-WebRequest -Uri $PlatformUrl -OutFile $InstallerPath -UseBasicParsing -TimeoutSec 10
        
        $downloadedFile = Get-Item $InstallerPath
        if ($downloadedFile.Length -gt 0) {
            Write-Success "Downloaded from RepSet platform"
            $downloadSuccess = $true
        }
    } catch {
        Write-Warning "RepSet platform not available: $($_.Exception.Message)"
    }
    
    # Fallback to embedded installer if platform fails
    if (-not $downloadSuccess) {
        Write-Info "Using embedded installer..."
        
        # Create the installer content directly
        $installerContent = @'
# RepSet Bridge Installer - Embedded Version
param([Parameter(Mandatory=$true)][string]$PairCode, [switch]$Silent = $false)
$ErrorActionPreference = "Stop"

function Write-Success { param([string]$Message) Write-Host "[OK] $Message" -ForegroundColor Green }
function Write-Error { param([string]$Message) Write-Host "[ERROR] $Message" -ForegroundColor Red }
function Write-Info { param([string]$Message) Write-Host "[INFO] $Message" -ForegroundColor Cyan }
function Write-Step { param([string]$Step, [string]$Message) Write-Host "[$Step] $Message" -ForegroundColor White }

if (-not $Silent) {
    Clear-Host
    Write-Host "RepSet Bridge Installer" -ForegroundColor Cyan
    Write-Host "======================" -ForegroundColor Cyan
    Write-Host "Pair Code: $PairCode" -ForegroundColor Gray
    Write-Host ""
}

try {
    Write-Step "1/4" "Checking administrator privileges"
    $currentUser = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($currentUser)
    if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
        throw "Administrator privileges required!"
    }
    Write-Success "Administrator privileges confirmed"

    Write-Step "2/4" "Downloading RepSet Bridge"
    $tempDir = Join-Path $env:TEMP "RepSetBridge-$(Get-Random)"
    New-Item -ItemType Directory -Path $tempDir -Force | Out-Null
    
    $zipPath = Join-Path $tempDir "GymDoorBridge.zip"
    $releaseUrl = "https://github.com/MAnishSingh13275/repset_bridge/releases/download/v1.4.0/GymDoorBridge-v1.4.0.zip"
    
    Invoke-WebRequest -Uri $releaseUrl -OutFile $zipPath -UseBasicParsing
    $zipInfo = Get-Item $zipPath
    $sizeMB = [math]::Round($zipInfo.Length / 1MB, 1)
    Write-Success "Downloaded v1.3.0 ($sizeMB MB)"

    Write-Step "3/4" "Installing bridge"
    $extractDir = Join-Path $tempDir "extracted"
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [System.IO.Compression.ZipFile]::ExtractToDirectory($zipPath, $extractDir)
    
    $executableFile = Get-ChildItem -Path $extractDir -Filter "gym-door-bridge.exe" -Recurse -File | Select-Object -First 1
    if (-not $executableFile) { throw "Executable not found" }

    $installDir = Join-Path ${env:ProgramFiles} "GymDoorBridge"
    $targetExe = Join-Path $installDir "gym-door-bridge.exe"
    $configFile = Join-Path $installDir "config.yaml"

    $service = Get-Service -Name "GymDoorBridge" -ErrorAction SilentlyContinue
    if ($service) {
        Stop-Service -Name "GymDoorBridge" -Force -ErrorAction SilentlyContinue
        & sc.exe delete "GymDoorBridge" | Out-Null
        Start-Sleep -Seconds 2
    }
    
    New-Item -ItemType Directory -Path $installDir -Force | Out-Null
    Copy-Item -Path $executableFile.FullName -Destination $targetExe -Force

    $configContent = @"
device_id: ""
device_key: ""
server_url: "https://repset.onezy.in"
tier: "normal"
queue_max_size: 10000
heartbeat_interval: 60
unlock_duration: 3000
database_path: "./bridge.db"
log_level: "info"
log_file: ""
enabled_adapters:
  - "simulator"
"@
    $configContent | Out-File -FilePath $configFile -Encoding UTF8 -Force

    & sc.exe create "GymDoorBridge" binPath= "`"$targetExe`" --config `"$configFile`"" start= auto DisplayName= "RepSet Gym Door Bridge" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Service installation failed" }
    Write-Success "Service installed"

    Write-Step "4/4" "Pairing device"
    $pairArgs = @("pair", "--pair-code", $PairCode, "--config", $configFile, "--timeout", "10")
    $pairProcess = Start-Process -FilePath $targetExe -ArgumentList $pairArgs -Wait -PassThru -NoNewWindow
    
    if ($pairProcess.ExitCode -eq 0) {
        Write-Success "Device paired successfully!"
    } else {
        Write-Info "Pairing exit code: $($pairProcess.ExitCode)"
    }

    Start-Service -Name "GymDoorBridge" -ErrorAction SilentlyContinue
    Write-Success "Installation completed successfully"

    Remove-Item -Path $tempDir -Recurse -Force -ErrorAction SilentlyContinue
    
} catch {
    Write-Error "Installation failed: $($_.Exception.Message)"
    exit 1
}
'@
        
        $installerContent | Out-File -FilePath $InstallerPath -Encoding UTF8 -Force
        Write-Success "Embedded installer ready"
        $downloadSuccess = $true
    }
    
    if (-not $downloadSuccess) {
        Write-Error "Failed to prepare installer"
        if (-not $Silent) { Read-Host "Press Enter to exit" }
        exit 1
    }

    # Execute installation
    Write-Step "3/3" "Executing installation"
    if ($PairCode) {
        Write-Info "Running installation with pairing code: $($PairCode.Substring(0,4))****"
        try {
            & $InstallerPath -PairCode $PairCode -Silent:$Silent
            if ($LASTEXITCODE -ne 0) {
                throw "Installation failed with exit code: $LASTEXITCODE"
            }
        } catch {
            Write-Error "Installation execution failed: $($_.Exception.Message)"
            throw
        }
    } else {
        Write-Error "Pairing code is required for installation"
        Write-Info "Please provide a pairing code from your RepSet dashboard"
        if (-not $Silent) { Read-Host "Press Enter to exit" }
        exit 1
    }

    # Success message
    Write-Host @"

  ================================================================
  |                                                              |
  |              UNIVERSAL INSTALLATION COMPLETED!              |
  |                                                              |
  ================================================================

"@ -ForegroundColor Green
    
    Write-Success "Installation completed successfully!"
    
    # Cleanup
    Remove-Item -Path $TempDir -Recurse -Force -ErrorAction SilentlyContinue

} catch {
    Write-Host @"

  ████████████████████████████████████████████████████████████████
  █                        ERROR                                 █
  ████████████████████████████████████████████████████████████████

  Installation Failed: $($_.Exception.Message)

  🚨 TROUBLESHOOTING:
  1. Verify you're running PowerShell as Administrator
  2. Check internet connectivity
  3. Temporarily disable antivirus/firewall
  4. Try manual installation from GitHub releases
  5. Contact support with the error message above

"@ -ForegroundColor Red

    exit 1
}

if (-not $Silent) {
    Write-Host ""
    Read-Host "Press Enter to exit"
}