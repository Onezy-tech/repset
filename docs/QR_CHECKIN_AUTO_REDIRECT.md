# QR Check-In Auto-Redirect After Sign-In

## Overview

When a user who is not signed in tries to check in via QR code, they are now automatically redirected back to complete their check-in after signing in. This provides a seamless experience without requiring users to scan the QR code again.

## How It Works

### 1. User Scans QR Code (Not Signed In)

```
User scans QR → Lands on /qr/check-in?c=...&s=...&g=... → 
Not authenticated → Shows "Sign In Required" screen
```

### 2. System Stores Check-In URL

When the unauthenticated state is detected:
- The full check-in URL (with QR parameters) is stored in `sessionStorage`
- Key: `qr_checkin_redirect`
- Value: Full URL like `/qr/check-in?c=CODE&s=SIGNATURE&g=GYM_ID`

### 3. User Signs In

```
User clicks "Sign In to Check In" → 
Redirects to /sign-in?redirect_url=... → 
User completes sign-in
```

### 4. Automatic Redirect Back

After successful sign-in:
- `QRCheckInRedirectHandler` component (in main layout) checks for stored URL
- If found, redirects user back to the check-in page
- Check-in process automatically resumes
- User is checked in without rescanning QR code

### 5. Check-In Completes

```
User lands back on check-in page → 
Auth state is now signed in → 
Auto-retry logic triggers → 
Check-in processes automatically → 
Success screen shown
```

## Implementation Details

### Components

#### 1. QR Check-In Page (`src/app/(main)/qr/check-in/page.tsx`)

**Key Features:**
- Detects unauthenticated state
- Stores check-in URL in sessionStorage
- Shows "Sign In Required" screen with clear CTA
- Auto-retries check-in after sign-in
- Clears stored URL after successful check-in

**Code Flow:**
```typescript
// Store URL when unauthenticated
useEffect(() => {
    if (state === "unauthenticated" && hasValidParams) {
        sessionStorage.setItem('qr_checkin_redirect', currentUrl);
    }
}, [state, hasValidParams]);

// Auto-retry when user signs in
useEffect(() => {
    if (isSignedIn && state === "unauthenticated" && hasValidParams) {
        sessionStorage.removeItem('qr_checkin_redirect');
        setState("idle");
        setTimeout(() => handleCheckIn(), 500);
    }
}, [isSignedIn, state, hasValidParams]);
```

#### 2. QR Check-In Redirect Handler (`src/components/auth/QRCheckInRedirectHandler.tsx`)

**Purpose:**
- Global component added to main layout
- Checks for stored check-in URL after sign-in
- Redirects user back to complete check-in

**Code:**
```typescript
export function QRCheckInRedirectHandler() {
    const { isLoaded, isSignedIn } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (isLoaded && isSignedIn) {
            const storedRedirect = sessionStorage.getItem('qr_checkin_redirect');
            if (storedRedirect) {
                sessionStorage.removeItem('qr_checkin_redirect');
                setTimeout(() => router.push(storedRedirect), 100);
            }
        }
    }, [isLoaded, isSignedIn, router]);

    return null;
}
```

#### 3. Main Layout (`src/app/(main)/layout.tsx`)

**Integration:**
```typescript
export default function AdminLayout({ children }) {
  return (
    <div>
      <QRCheckInRedirectHandler />
      <Header />
      <main>{children}</main>
    </div>
  );
}
```

## User Experience

### Before (Without Auto-Redirect)

1. User scans QR code
2. Sees "Sign In Required"
3. Signs in
4. Lands on dashboard or home page
5. **Has to scan QR code again** ❌
6. Finally checks in

### After (With Auto-Redirect)

1. User scans QR code
2. Sees "Sign In Required" with clear message
3. Clicks "Sign In to Check In"
4. Signs in
5. **Automatically redirected back to check-in** ✅
6. Check-in completes automatically
7. Sees success screen

## Technical Details

### SessionStorage Usage

**Why sessionStorage?**
- Persists across page navigation
- Cleared when tab/window closes
- Secure (not accessible cross-origin)
- Simple to implement

**Storage Key:**
```typescript
const STORAGE_KEY = 'qr_checkin_redirect';
```

**Storage Format:**
```typescript
// Stored value
sessionStorage.setItem('qr_checkin_redirect', 
  '/qr/check-in?c=ABC123&s=XYZ789&g=gym_123'
);
```

### Timing and Delays

**Why delays?**
- Ensures auth state is fully propagated
- Prevents race conditions
- Allows Clerk to complete authentication

**Delay Values:**
```typescript
// After sign-in redirect
setTimeout(() => router.push(storedRedirect), 100);

// After auth state change
setTimeout(() => handleCheckIn(), 500);
```

### Error Handling

**Scenarios Handled:**

1. **Invalid QR Parameters**
   - Shows error immediately
   - Does not store redirect URL

2. **Sign-In Cancelled**
   - URL remains in sessionStorage
   - User can try again later

3. **Network Error During Check-In**
   - Shows retry button
   - Stored URL persists for retry

4. **Duplicate Check-In**
   - Shows duplicate error
   - Clears stored URL
   - Offers check-out option

## Security Considerations

### 1. URL Validation

The system validates QR parameters before storing:
```typescript
const hasValidParams = code && signature && gymId;

if (hasValidParams) {
    sessionStorage.setItem('qr_checkin_redirect', currentUrl);
}
```

### 2. Signature Verification

QR code signature is verified server-side:
- Prevents tampering
- Ensures QR code authenticity
- Validates gym ownership

### 3. SessionStorage Security

- Only accessible from same origin
- Cleared on tab close
- Not sent to server automatically
- Protected by browser security

### 4. Auth State Verification

Before processing check-in:
```typescript
if (isLoaded && isSignedIn && hasValidParams) {
    // Process check-in
}
```

## Testing

### Test Scenario 1: Happy Path

1. ✅ User not signed in scans QR code
2. ✅ Sees "Sign In Required" screen
3. ✅ Clicks "Sign In to Check In"
4. ✅ Completes sign-in
5. ✅ Automatically redirected to check-in page
6. ✅ Check-in processes automatically
7. ✅ Sees success screen

### Test Scenario 2: Invalid QR Code

1. ✅ User not signed in scans invalid QR
2. ✅ Sees error immediately
3. ✅ No redirect URL stored
4. ✅ Sign-in button not shown

### Test Scenario 3: Sign-In Cancelled

1. ✅ User not signed in scans QR code
2. ✅ Clicks "Sign In to Check In"
3. ✅ Cancels sign-in
4. ✅ URL remains in sessionStorage
5. ✅ Can try again later

### Test Scenario 4: Already Checked In

1. ✅ User signs in
2. ✅ Redirected to check-in page
3. ✅ Shows "Already Checked In" error
4. ✅ Stored URL is cleared
5. ✅ Offers check-out option

### Test Scenario 5: Multiple Tabs

1. ✅ User opens QR check-in in Tab 1
2. ✅ Signs in in Tab 2
3. ✅ Tab 1 detects auth change
4. ✅ Auto-retries check-in
5. ✅ Both tabs show success

## Troubleshooting

### Issue: Redirect Not Working

**Symptoms:**
- User signs in but not redirected back
- Lands on dashboard instead

**Solutions:**
1. Check browser console for errors
2. Verify sessionStorage is enabled
3. Check if QRCheckInRedirectHandler is in layout
4. Verify auth state is loaded

**Debug:**
```typescript
// Check stored URL
console.log(sessionStorage.getItem('qr_checkin_redirect'));

// Check auth state
console.log({ isLoaded, isSignedIn });
```

### Issue: Check-In Not Auto-Processing

**Symptoms:**
- Redirected back but check-in doesn't start
- Stuck on loading screen

**Solutions:**
1. Check QR parameters are valid
2. Verify auth state is fully loaded
3. Check network connection
4. Look for errors in console

**Debug:**
```typescript
// Check QR parameters
console.log({ code, signature, gymId });

// Check state
console.log({ state, isSignedIn, hasValidParams });
```

### Issue: Stored URL Not Cleared

**Symptoms:**
- Keeps redirecting to old check-in
- Can't access other pages

**Solutions:**
1. Manually clear sessionStorage
2. Close and reopen tab
3. Check for errors in redirect logic

**Manual Clear:**
```typescript
sessionStorage.removeItem('qr_checkin_redirect');
```

## Future Enhancements

### 1. Deep Linking

Support for mobile app deep links:
```typescript
// Store app deep link
sessionStorage.setItem('qr_checkin_redirect', 
  'gymapp://check-in?c=...&s=...&g=...'
);
```

### 2. Redirect Expiry

Add expiration to stored URLs:
```typescript
const redirect = {
    url: currentUrl,
    expiresAt: Date.now() + (5 * 60 * 1000) // 5 minutes
};
sessionStorage.setItem('qr_checkin_redirect', JSON.stringify(redirect));
```

### 3. Multiple Redirects

Support multiple pending check-ins:
```typescript
const redirects = JSON.parse(
    sessionStorage.getItem('qr_checkin_redirects') || '[]'
);
redirects.push(currentUrl);
sessionStorage.setItem('qr_checkin_redirects', JSON.stringify(redirects));
```

### 4. Analytics

Track redirect success rate:
```typescript
// Log redirect attempt
analytics.track('qr_checkin_redirect_stored', {
    gymId,
    timestamp: Date.now()
});

// Log redirect success
analytics.track('qr_checkin_redirect_completed', {
    gymId,
    duration: Date.now() - storedTimestamp
});
```

## Best Practices

### 1. Clear Stored URLs

Always clear after use:
```typescript
// After successful check-in
sessionStorage.removeItem('qr_checkin_redirect');

// After error (if not retryable)
sessionStorage.removeItem('qr_checkin_redirect');
```

### 2. Validate Before Storing

Only store valid URLs:
```typescript
if (hasValidParams && code && signature && gymId) {
    sessionStorage.setItem('qr_checkin_redirect', currentUrl);
}
```

### 3. Handle Edge Cases

Consider all scenarios:
- User closes tab before signing in
- User signs in on different device
- QR code expires during sign-in
- Network error during redirect

### 4. Provide Feedback

Keep user informed:
```typescript
<p className="text-xs text-center text-muted-foreground">
    You'll be redirected back to complete your check-in
</p>
```

## Summary

The QR check-in auto-redirect feature provides a seamless experience for users who need to sign in before checking in. By storing the check-in URL in sessionStorage and automatically redirecting after authentication, users don't need to scan the QR code again, reducing friction and improving the overall user experience.

**Key Benefits:**
- ✅ Seamless user experience
- ✅ No need to rescan QR code
- ✅ Clear user feedback
- ✅ Secure implementation
- ✅ Handles edge cases
- ✅ Easy to test and debug
