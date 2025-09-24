# Test script to validate the fixed installer logic
Write-Host "Testing Fixed Installer Logic" -ForegroundColor Cyan
Write-Host "=============================" -ForegroundColor Cyan

# Create temp directory
$tempDir = "$env:TEMP\TestInstallerFix-$(Get-Random)"
New-Item -ItemType Directory -Path $tempDir -Force | Out-Null
Write-Host "Temp directory: $tempDir"

try {
    # Download and extract (same as installer)
    $zipPath = "$tempDir\GymDoorBridge.zip"
    Write-Host "Downloading ZIP..."
    Invoke-WebRequest -Uri "https://github.com/MAnishSingh13275/repset_bridge/releases/download/v1.0.0/GymDoorBridge-v1.0.0.zip" -OutFile $zipPath -UseBasicParsing
    
    Write-Host "Extracting ZIP..."
    $extractDir = "$tempDir\extracted"
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [System.IO.Compression.ZipFile]::ExtractToDirectory($zipPath, $extractDir)
    
    # Test the fixed search logic
    Write-Host "Testing executable search logic..." -ForegroundColor Yellow
    
    # Try multiple approaches to find the executable (same as fixed installer)
    $executableFile = $null
    
    # Method 1: Direct search with -Filter
    Write-Host "Method 1: Filter search..."
    try {
        $executableFile = Get-ChildItem -Path $extractDir -Filter "gym-door-bridge.exe" -Recurse -File -ErrorAction Stop | Select-Object -First 1
        if ($executableFile) {
            Write-Host "  SUCCESS: Found with Filter method" -ForegroundColor Green
            Write-Host "  Path: $($executableFile.FullName)" -ForegroundColor Green
        }
    } catch {
        Write-Host "  FAILED: Filter method error: $($_.Exception.Message)" -ForegroundColor Red
    }
    
    # Method 2: Search with -Name if Filter failed
    if (-not $executableFile) {
        Write-Host "Method 2: Name search..."
        try {
            $found = Get-ChildItem -Path $extractDir -Name "gym-door-bridge.exe" -Recurse -ErrorAction Stop | Select-Object -First 1
            if ($found) {
                $executableFile = Get-Item (Join-Path $extractDir $found)
                Write-Host "  SUCCESS: Found with Name method" -ForegroundColor Green
                Write-Host "  Path: $($executableFile.FullName)" -ForegroundColor Green
            }
        } catch {
            Write-Host "  FAILED: Name method error: $($_.Exception.Message)" -ForegroundColor Red
        }
    }
    
    # Method 3: Manual search through all files
    if (-not $executableFile) {
        Write-Host "Method 3: Manual search..."
        try {
            $allFiles = Get-ChildItem -Path $extractDir -Recurse -File -ErrorAction SilentlyContinue
            $executableFile = $allFiles | Where-Object { $_.Name -eq "gym-door-bridge.exe" } | Select-Object -First 1
            if ($executableFile) {
                Write-Host "  SUCCESS: Found with Manual method" -ForegroundColor Green
                Write-Host "  Path: $($executableFile.FullName)" -ForegroundColor Green
            }
        } catch {
            Write-Host "  FAILED: Manual method error: $($_.Exception.Message)" -ForegroundColor Red
        }
    }
    
    # Final result
    if ($executableFile) {
        Write-Host ""
        Write-Host "OVERALL RESULT: SUCCESS!" -ForegroundColor Green
        Write-Host "Found executable: $($executableFile.FullName)" -ForegroundColor Green
        Write-Host "File size: $([math]::Round($executableFile.Length / 1MB, 2)) MB" -ForegroundColor Green
        
        # Test if we can get the install directory
        $installDir = Split-Path $executableFile.FullName -Parent
        Write-Host "Install directory would be: $installDir" -ForegroundColor Green
        
        Write-Host ""
        Write-Host "The fixed installer should work!" -ForegroundColor Green
    } else {
        Write-Host ""
        Write-Host "OVERALL RESULT: FAILURE!" -ForegroundColor Red
        Write-Host "Could not find gym-door-bridge.exe with any method" -ForegroundColor Red
    }
    
} catch {
    Write-Host "Error during test: $($_.Exception.Message)" -ForegroundColor Red
} finally {
    # Cleanup
    if (Test-Path $tempDir) {
        Remove-Item $tempDir -Recurse -Force -ErrorAction SilentlyContinue
        Write-Host "Cleaned up temp directory" -ForegroundColor Gray
    }
}

Write-Host ""
Write-Host "Test completed!"