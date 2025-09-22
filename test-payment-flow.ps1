# Test Payment Flow and Billing Availability
# This script verifies the payment success page and subscription activation

Write-Host "Testing Payment Flow and Billing Availability..." -ForegroundColor Green

# Check if the server is running
Write-Host "`n1. Checking if Next.js server is running..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3001" -TimeoutSec 5 -UseBasicParsing
    if ($response.StatusCode -eq 200) {
        Write-Host "✓ Server is running on http://localhost:3001" -ForegroundColor Green
    }
} catch {
    Write-Host "✗ Server is not running. Please start with 'npm run dev'" -ForegroundColor Red
    Write-Host "Exiting..." -ForegroundColor Red
    exit 1
}

# Test subscription success page accessibility
Write-Host "`n2. Testing subscription success page accessibility..." -ForegroundColor Yellow
try {
    $successPageUrl = "http://localhost:3001/subscription/success"
    $response = Invoke-WebRequest -Uri $successPageUrl -TimeoutSec 10 -UseBasicParsing
    if ($response.StatusCode -eq 200) {
        Write-Host "✓ Subscription success page is accessible" -ForegroundColor Green
    }
} catch {
    Write-Host "✗ Cannot access subscription success page" -ForegroundColor Red
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
}

# Test subscription dashboard accessibility 
Write-Host "`n3. Testing subscription dashboard accessibility..." -ForegroundColor Yellow
try {
    $dashboardUrl = "http://localhost:3001/subscription/dashboard"
    $response = Invoke-WebRequest -Uri $dashboardUrl -TimeoutSec 10 -UseBasicParsing
    if ($response.StatusCode -eq 200) {
        Write-Host "✓ Subscription dashboard is accessible" -ForegroundColor Green
    }
} catch {
    Write-Host "✗ Cannot access subscription dashboard" -ForegroundColor Red
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
}

# Check environment variables for Razorpay configuration
Write-Host "`n4. Checking Razorpay configuration..." -ForegroundColor Yellow
$envFile = ".env.local"
if (Test-Path $envFile) {
    $envContent = Get-Content $envFile
    $razorpayKeyFound = $envContent | Where-Object { $_ -match "RAZORPAY_KEY_ID" }
    $razorpaySecretFound = $envContent | Where-Object { $_ -match "RAZORPAY_KEY_SECRET" }
    
    if ($razorpayKeyFound) {
        Write-Host "✓ RAZORPAY_KEY_ID is configured" -ForegroundColor Green
    } else {
        Write-Host "✗ RAZORPAY_KEY_ID not found in .env.local" -ForegroundColor Red
    }
    
    if ($razorpaySecretFound) {
        Write-Host "✓ RAZORPAY_KEY_SECRET is configured" -ForegroundColor Green
    } else {
        Write-Host "✗ RAZORPAY_KEY_SECRET not found in .env.local" -ForegroundColor Red
    }
} else {
    Write-Host "✗ .env.local file not found" -ForegroundColor Red
}

# Test tRPC API health
Write-Host "`n5. Testing tRPC API health..." -ForegroundColor Yellow
try {
    $trpcUrl = "http://localhost:3001/api/trpc/healthcheck.health"
    $response = Invoke-WebRequest -Uri $trpcUrl -TimeoutSec 10 -UseBasicParsing
    if ($response.StatusCode -eq 200) {
        Write-Host "✓ tRPC API is healthy" -ForegroundColor Green
    }
} catch {
    Write-Host "✗ tRPC API health check failed" -ForegroundColor Red
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`n=== Test Summary ===" -ForegroundColor Cyan
Write-Host "If all tests pass, the payment flow should work correctly." -ForegroundColor White
Write-Host "If any tests fail, check the specific error messages above." -ForegroundColor White

Write-Host "`n=== Manual Testing Steps ===" -ForegroundColor Cyan
Write-Host "1. Navigate to payment page and complete a test payment" -ForegroundColor White
Write-Host "2. Verify redirect to /subscription/success" -ForegroundColor White
Write-Host "3. Check that subscription status shows as Active with checkmark" -ForegroundColor White
Write-Host "4. Verify billing information is displayed correctly" -ForegroundColor White
Write-Host "5. Test the Check Status button if subscription appears pending" -ForegroundColor White
Write-Host "6. Navigate to subscription dashboard to verify billing is available" -ForegroundColor White

Write-Host "`nTest completed!" -ForegroundColor Green