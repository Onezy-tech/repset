# RepSet Bridge - SIMPLE ONE-LINE INSTALLER
# This script downloads and runs the working installer with the provided pair code
# Usage: .\simple-install.ps1 -PairCode "YOUR-CODE-HERE"

param(
    [Parameter(Mandatory=$true)]
    [string]$PairCode
)

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "================================================================" -ForegroundColor Green
Write-Host "|                                                              |" -ForegroundColor Green
Write-Host "|                REPSET SIMPLE INSTALLER                       |" -ForegroundColor Green
Write-Host "|                                                              |" -ForegroundColor Green
Write-Host "================================================================" -ForegroundColor Green
Write-Host ""
Write-Host "Downloading and running RepSet Bridge installer..." -ForegroundColor Cyan
Write-Host "Pair Code: $PairCode" -ForegroundColor Gray
Write-Host ""

try {
    # Download the working installer
    Write-Host "[1/2] Downloading installer..." -ForegroundColor White
    $installerUrl = "https://raw.githubusercontent.com/MAnishSingh13275/repset_bridge/main/repset-final-installer.ps1"
    Invoke-WebRequest -Uri $installerUrl -OutFile "repset-installer.ps1" -UseBasicParsing
    Write-Host "      [OK] Installer downloaded" -ForegroundColor Green
    
    # Run the installer with the pair code
    Write-Host "[2/2] Running installer..." -ForegroundColor White
    & .\repset-installer.ps1 -PairCode $PairCode
    
    # Clean up
    Remove-Item "repset-installer.ps1" -ErrorAction SilentlyContinue
    
    Write-Host ""
    Write-Host "================================================================" -ForegroundColor Green
    Write-Host "|                                                              |" -ForegroundColor Green
    Write-Host "|                   INSTALLATION COMPLETE!                    |" -ForegroundColor Green
    Write-Host "|                                                              |" -ForegroundColor Green
    Write-Host "================================================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "Your RepSet Bridge is now installed and connected!" -ForegroundColor Green
    
} catch {
    Write-Host ""
    Write-Host "================================================================" -ForegroundColor Red
    Write-Host "|                         ERROR                                |" -ForegroundColor Red
    Write-Host "|                                                              |" -ForegroundColor Red
    Write-Host "|                 Installation Failed                         |" -ForegroundColor Red
    Write-Host "|                                                              |" -ForegroundColor Red
    Write-Host "================================================================" -ForegroundColor Red
    Write-Host ""
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please contact support with this error message." -ForegroundColor Yellow
    Write-Host ""
    exit 1
}