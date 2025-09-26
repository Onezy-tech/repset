# RepSet Bridge Web Installer - FIXED VERSION
# URL: https://repset.onezy.in/install-bridge.ps1
# Usage: irm https://repset.onezy.in/install-bridge.ps1 | iex -PairCode "YOUR_CODE"

param(
    [Parameter(Mandatory=$false)]
    [string]$PairCode,
    
    [Parameter(Mandatory=$false)]
    [string]$GymId,
    
    [Parameter(Mandatory=$false)]
    [switch]$Force
)

# Fixed installer that downloads and runs the working version
$ErrorActionPreference = "Stop"

# Color functions for better UX (ASCII only)
function Write-Success { param($Message) Write-Host "  [OK] $Message" -ForegroundColor Green }
function Write-Error { param($Message) Write-Host "  [ERROR] $Message" -ForegroundColor Red }
function Write-Warning { param($Message) Write-Host "  [WARNING] $Message" -ForegroundColor Yellow }
function Write-Info { param($Message) Write-Host "  [INFO] $Message" -ForegroundColor Cyan }
function Write-Header { param($Message) Write-Host "`n[STEP] $Message" -ForegroundColor White -BackgroundColor DarkBlue }

# Check admin privileges
Write-Header "RepSet Bridge Web Installer"
Write-Host @"

  ================================================================
  |                                                              |
  |           REPSET BRIDGE - WEB INSTALLER v3.0                |
  |                                                              |
  |          Downloads the latest working installer              |
  |                                                              |
  ================================================================

"@ -ForegroundColor Cyan

$currentUser = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = New-Object Security.Principal.WindowsPrincipal($currentUser)

if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Error "Administrator privileges required!"
    Write-Info "Please run: Start-Process PowerShell -Verb RunAs"
    Write-Info "Then run: irm https://repset.onezy.in/install-bridge.ps1 | iex$(if($PairCode){" -PairCode `"$PairCode`""})"
    exit 1
}

Write-Success "Administrator privileges confirmed"

# Download and execute the fixed installer
Write-Header "Downloading Fixed Installer"
$tempDir = "$env:TEMP\RepSetWebInstall-$(Get-Random)"
New-Item -ItemType Directory -Path $tempDir -Force | Out-Null

# Download the final working installer
$installerUrl = "https://raw.githubusercontent.com/MAnishSingh13275/repset_bridge/main/repset-final-installer.ps1"
$installerPath = "$tempDir\repset-installer.ps1"

try {
    Invoke-WebRequest -Uri $installerUrl -OutFile $installerPath -UseBasicParsing
    Write-Success "Downloaded working installer"
} catch {
    throw "Failed to download installer: $($_.Exception.Message)"
}

# Execute the working installer
Write-Header "Executing Installation"
if ($PairCode) {
    & $installerPath -PairCode $PairCode
} else {
    & $installerPath -PairCode "MANUAL_PAIRING_REQUIRED"
}

# Cleanup
Remove-Item $tempDir -Recurse -Force -ErrorAction SilentlyContinue

Write-Success "Installation completed successfully!"
