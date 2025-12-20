# Socket Security Implementation

## Overview

This document explains the secure implementation of socket authentication for the Biometric Panel feature.

## Security Issue (Fixed)

**Previous Implementation (INSECURE):**
- Used `NEXT_PUBLIC_SOCKET_SECRET` environment variable
- The `NEXT_PUBLIC_` prefix caused the secret to be embedded in client-side JavaScript
- Anyone could inspect the browser's JavaScript bundle and extract the secret

**Current Implementation (SECURE):**
- Socket secret is now `SOCKET_SECRET` (no `NEXT_PUBLIC_` prefix)
- Secret remains server-side only
- Client requests authentication through a secure API endpoint

## How It Works

### 1. Client Request
The BiometricPanel component requests socket authentication:

```typescript
const response = await fetch("/api/socket/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ gymId }),
});
```

### 2. Server Validation
The API endpoint (`/api/socket/auth`) performs:
- User authentication check (via Clerk)
- Gym access verification
- Permission validation (ADMIN or STAFF role required)

### 3. Secure Response
If authorized, the server returns:
```json
{
    "socketUrl": "https://your-socket-server.onrender.com",
    "auth": {
        "gymId": "gym_123",
        "type": "ADMIN",
        "secret": "server_side_secret_only"
    }
}
```

### 4. Socket Connection
The client uses the provided auth object to connect to the socket server.

## Environment Variables

### Required Variables

```env
# Public - Safe to expose (URL only)
NEXT_PUBLIC_SOCKET_SERVER_URL=https://your-socket-server.onrender.com

# Private - Server-side only (NEVER use NEXT_PUBLIC_ prefix)
SOCKET_SECRET=your_secure_socket_secret_key
```

### Important Notes

1. **Never use `NEXT_PUBLIC_` prefix for secrets** - This exposes them to the client
2. **Rotate the secret** - If you previously used `NEXT_PUBLIC_SOCKET_SECRET`, generate a new secret
3. **Match server configuration** - Ensure `SOCKET_SECRET` matches your socket server's `ADMIN_SECRET`

## Deployment Checklist

When deploying to Vercel or other platforms:

- [ ] Set `SOCKET_SECRET` in environment variables (without `NEXT_PUBLIC_` prefix)
- [ ] Set `NEXT_PUBLIC_SOCKET_SERVER_URL` with your socket server URL
- [ ] Remove any old `NEXT_PUBLIC_SOCKET_SECRET` variables
- [ ] Verify `.env` file is in `.gitignore`
- [ ] Generate a new strong secret if the old one was exposed

## Generating a Strong Secret

Use one of these methods to generate a secure secret:

```bash
# Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# OpenSSL
openssl rand -hex 32

# Python
python -c "import secrets; print(secrets.token_hex(32))"
```

## API Endpoint Details

**Endpoint:** `POST /api/socket/auth`

**Request Body:**
```json
{
    "gymId": "gym_123"
}
```

**Response (Success):**
```json
{
    "socketUrl": "https://socket-server.com",
    "auth": {
        "gymId": "gym_123",
        "type": "ADMIN",
        "secret": "server_secret"
    }
}
```

**Error Responses:**
- `401 Unauthorized` - User not authenticated
- `400 Bad Request` - Missing gymId
- `403 Forbidden` - User lacks access or permissions
- `500 Internal Server Error` - Server error

## Security Benefits

1. **Secret Protection** - Socket secret never reaches the client
2. **Access Control** - Only authenticated users with proper permissions can connect
3. **Gym Isolation** - Users can only access sockets for gyms they belong to
4. **Audit Trail** - Server logs all authentication attempts
5. **Easy Rotation** - Secret can be changed without client code updates
