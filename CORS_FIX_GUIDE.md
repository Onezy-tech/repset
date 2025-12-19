# CORS Issue Fix - Complete Guide

## Problem
Getting `400 Bad Request` on OPTIONS requests to `https://repset.onezy.in/` due to CORS preflight failure.

## Root Cause
Environment configuration was set for ngrok tunnel instead of preview domain, causing origin mismatch.

## Important: Environment Setup
- **Preview/Development**: `repset.onezy.in` (uses Clerk test keys)
- **Production**: `repset.in` (uses Clerk live keys - configured in Vercel)

## Solution Applied

### 1. Updated `.env` file (for preview site: repset.onezy.in)
- Changed `NEXTAUTH_URL` from ngrok to `https://repset.onezy.in`
- Added `NEXT_PUBLIC_APP_URL=https://repset.onezy.in`
- Using Clerk **test keys** (pk_test_* and sk_test_*)
- **No need** for `NEXT_PUBLIC_CLERK_DOMAIN` in development mode

### 2. Next Steps

#### A. Restart Your Application
```bash
npm run build
npm start
```

Or if using Docker:
```bash
docker-compose down
docker-compose up --build
```

#### B. Verify Clerk Configuration
1. Go to [Clerk Dashboard](https://dashboard.clerk.com)
2. Select your **development/test** application
3. Navigate to **Allowed Origins** section
4. Ensure these are added:
   - `https://repset.onezy.in`
   - `http://localhost:3000` (for local dev)

#### C. Vercel Environment Variables Setup

**For Preview Deployment (repset.onezy.in):**
- `NEXTAUTH_URL=https://repset.onezy.in`
- `NEXT_PUBLIC_APP_URL=https://repset.onezy.in`
- Use Clerk **test keys** (pk_test_* and sk_test_*)

**For Production Deployment (repset.in):**
- `NEXTAUTH_URL=https://repset.in`
- `NEXT_PUBLIC_APP_URL=https://repset.in`
- `NEXT_PUBLIC_CLERK_DOMAIN=clerk.repset.in`
- Use Clerk **live keys** (pk_live_* and sk_live_*)

#### D. Test the Fix
1. Clear browser cache and cookies
2. Open DevTools Network tab
3. Reload your application
4. Check that OPTIONS requests return `200 OK`
5. Verify authentication flow works

## For Local Development

If you want to use ngrok for local development, create a `.env.local` file:

```env
NEXTAUTH_URL=https://your-ngrok-url.ngrok-free.app
NEXT_PUBLIC_APP_URL=https://your-ngrok-url.ngrok-free.app
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

## Common Issues

### Issue: Still getting CORS errors
**Solution**: 
- Clear browser cache completely
- Check that your DNS is pointing correctly to your server
- Verify SSL certificate is valid for `repset.onezy.in`

### Issue: Clerk authentication fails
**Solution**:
- Ensure Clerk domain is properly configured
- Check that production keys are active
- Verify webhook URLs in Clerk dashboard

### Issue: 404 on API routes
**Solution**:
- Ensure `NEXTAUTH_URL` matches your actual domain
- Check that your reverse proxy (if any) is configured correctly

## Additional Configuration

Your CSP headers in `next.config.mjs` already include the necessary domains. No changes needed there.

## Support
If issues persist, check:
- Server logs for detailed error messages
- Browser console for client-side errors
- Network tab for failed requests with full headers
