# Design Document

## Overview

The Content Security Policy (CSP) configuration in `next.config.mjs` needs to be updated to allow Clerk authentication scripts from the custom domain `clerk.repset.onezy.in`. Currently, the CSP only allows Clerk scripts from `https://*.clerk.accounts.dev` and `https://clerk.com`, but the application is trying to load scripts from a custom Clerk domain which is being blocked.

The solution involves updating the CSP `script-src` directive to include the custom Clerk domain while maintaining security best practices.

## Architecture

The CSP configuration is centrally managed in the Next.js configuration file (`next.config.mjs`) within the `headers()` function. The fix will be implemented by:

1. Adding the custom Clerk domain to the existing CSP script-src directive
2. Ensuring the domain is also included in other relevant CSP directives (connect-src, img-src, frame-src)
3. Maintaining the existing security posture while enabling the required functionality

## Components and Interfaces

### CSP Configuration Component
- **Location**: `next.config.mjs` - `headers()` function
- **Current State**: Contains CSP with Clerk domains `https://*.clerk.accounts.dev` and `https://clerk.com`
- **Required Changes**: Add `https://clerk.repset.onezy.in` to relevant CSP directives

### Affected CSP Directives
1. **script-src**: Must include `https://clerk.repset.onezy.in` to allow JavaScript loading
2. **connect-src**: Should include the domain for API calls and WebSocket connections
3. **img-src**: Should include the domain for any images served by Clerk
4. **frame-src**: Should include the domain for embedded authentication frames

## Data Models

No data model changes are required. This is purely a configuration update.

## Error Handling

### Current Error
```
Refused to load the script 'https://clerk.repset.onezy.in/npm/@clerk/clerk-js@5/dist/clerk.browser.js' because it violates the following Content Security Policy directive: "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://maps.googleapis.com https://maps.gstatic.com https://*.clerk.accounts.dev https://clerk.com"
```

### Expected Resolution
After the fix, the Clerk script should load without CSP violations, and authentication should work seamlessly.

### Fallback Strategy
If the custom domain approach fails, the configuration should maintain the existing Clerk domains as fallbacks to ensure authentication continues to work.

## Testing Strategy

### Manual Testing
1. **Browser Console Check**: Verify no CSP violation errors appear in browser console
2. **Authentication Flow**: Test complete sign-in/sign-up flow to ensure functionality
3. **Network Tab**: Confirm Clerk scripts load successfully from the custom domain

### Automated Testing
1. **CSP Header Validation**: Update existing CSP tests to verify the new domain is included
2. **Integration Tests**: Ensure authentication flows continue to work after CSP changes
3. **Security Tests**: Verify that only intended domains are allowed and no overly permissive rules are introduced

### Test Cases
1. Load application and verify no CSP errors in console
2. Attempt authentication and verify successful completion
3. Check that other security headers remain unchanged
4. Verify CSP header contains the new Clerk domain
5. Test in different browsers to ensure compatibility

## Implementation Notes

- The change should be minimal and focused only on adding the required domain
- Existing CSP rules should remain unchanged to maintain security
- The fix should be environment-agnostic (work in both development and production)
- Consider using environment variables if different Clerk domains are needed per environment