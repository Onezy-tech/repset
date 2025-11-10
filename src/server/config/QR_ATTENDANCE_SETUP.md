# QR Attendance System Configuration

This document explains how to configure the QR code-based attendance system.

## Environment Variables

### Required Variables

#### QR_CODE_SECRET
- **Description**: Secret key used for HMAC-SHA256 signature generation to secure QR codes
- **Format**: Hex string (recommended)
- **Minimum Length**: 32 characters
- **Recommended Length**: 64 characters (256-bit)
- **Security**: This secret must be kept confidential and should never be exposed to clients

**How to generate a secure secret:**

```bash
# Using Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Using OpenSSL
openssl rand -hex 32

# Using PowerShell (Windows)
[System.Convert]::ToHexString([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
```

### Optional Configuration Variables

#### QR_CODE_DUPLICATE_WINDOW_HOURS
- **Description**: Time window (in hours) to prevent duplicate check-ins at the same gym
- **Default**: 4 hours (for members)
- **Range**: 1-24 hours recommended
- **Note**: Staff use a same-day window regardless of this setting

#### QR_CODE_MAX_SCANS_PER_MINUTE
- **Description**: Maximum number of QR code scans allowed per minute per QR code (rate limiting)
- **Default**: 100
- **Range**: 10-1000 recommended
- **Purpose**: Prevents abuse and ensures system stability

### Feature Flags

#### ENABLE_QR_ATTENDANCE
- **Description**: Master switch to enable/disable the QR attendance feature
- **Default**: true
- **Values**: "true" or "false"

#### ENABLE_QR_CHECKOUT
- **Description**: Enable/disable the checkout functionality for QR attendance
- **Default**: true
- **Values**: "true" or "false"
- **Note**: When enabled, users can check out to record their departure time

## Configuration Files

### Environment Files
- `.env` - Local development environment variables (not committed to git)
- `.env.example` - Template with all required variables (committed to git)

### Configuration Modules
- `src/lib/env.ts` - Environment variable validation and type-safe access
- `src/server/config/environmentValidator.ts` - Comprehensive environment validation
- `src/server/config/qrAttendance.ts` - QR attendance-specific configuration utilities

## Usage in Code

### Accessing Configuration

```typescript
import { qrAttendanceConfig } from '@/lib/env';

// Access configuration values
const secret = qrAttendanceConfig.secret;
const duplicateWindow = qrAttendanceConfig.duplicateWindowHours;
const maxScans = qrAttendanceConfig.maxScansPerMinute;
const isEnabled = qrAttendanceConfig.enabled;
const isCheckoutEnabled = qrAttendanceConfig.checkoutEnabled;
```

### Using Configuration Utilities

```typescript
import {
    getQRAttendanceConfig,
    isQRAttendanceEnabled,
    isQRCheckoutEnabled,
    getDuplicateWindowMs,
    validateQRAttendanceConfig
} from '@/server/config/qrAttendance';

// Check if feature is enabled
if (isQRAttendanceEnabled()) {
    // QR attendance logic
}

// Get duplicate window in milliseconds
const windowMs = getDuplicateWindowMs();

// Validate configuration (throws error if invalid)
validateQRAttendanceConfig();
```

## Security Considerations

### QR_CODE_SECRET Security
1. **Never commit** the actual secret to version control
2. **Use different secrets** for development, staging, and production
3. **Rotate secrets periodically** (every 6-12 months recommended)
4. **Use a cryptographically secure** random generator
5. **Store securely** in production (use secret management services)

### Production Checklist
- [ ] QR_CODE_SECRET is at least 64 characters (256-bit)
- [ ] QR_CODE_SECRET is unique and randomly generated
- [ ] QR_CODE_SECRET is stored in a secure secret management system
- [ ] ENABLE_QR_ATTENDANCE is set appropriately
- [ ] QR_CODE_DUPLICATE_WINDOW_HOURS is configured for your use case
- [ ] QR_CODE_MAX_SCANS_PER_MINUTE is set to prevent abuse
- [ ] Environment validation passes without errors

## Validation

The system automatically validates all QR attendance configuration on startup:

```typescript
import { validateEnvironment } from '@/server/config/environmentValidator';

const validation = validateEnvironment();

if (!validation.isValid) {
    console.error('Environment validation failed:', validation.summary);
}
```

### Common Validation Errors

1. **QR_CODE_SECRET too short**: Increase to at least 32 characters (64 recommended)
2. **QR_CODE_SECRET missing**: Generate and set a secure secret
3. **Invalid duplicate window**: Must be a positive number (1-24 recommended)
4. **Invalid max scans**: Must be a positive number (10-1000 recommended)

## Troubleshooting

### Issue: "QR_CODE_SECRET is required"
**Solution**: Set the QR_CODE_SECRET environment variable using one of the generation methods above.

### Issue: "QR_CODE_SECRET must be at least 32 characters"
**Solution**: Generate a longer secret (64 characters recommended for 256-bit security).

### Issue: QR codes not working
**Checklist**:
1. Verify ENABLE_QR_ATTENDANCE=true
2. Verify QR_CODE_SECRET is set and valid
3. Check application logs for validation errors
4. Ensure database migrations have been run

### Issue: Too many "duplicate check-in" errors
**Solution**: Increase QR_CODE_DUPLICATE_WINDOW_HOURS or adjust the logic for your use case.

### Issue: Rate limiting blocking legitimate users
**Solution**: Increase QR_CODE_MAX_SCANS_PER_MINUTE value.

## Development vs Production

### Development
```env
QR_CODE_SECRET=dev_secret_for_testing_only_not_for_production_use_32chars
QR_CODE_DUPLICATE_WINDOW_HOURS=4
QR_CODE_MAX_SCANS_PER_MINUTE=100
ENABLE_QR_ATTENDANCE=true
ENABLE_QR_CHECKOUT=true
```

### Production
```env
QR_CODE_SECRET=<64-character-hex-string-from-secure-generator>
QR_CODE_DUPLICATE_WINDOW_HOURS=4
QR_CODE_MAX_SCANS_PER_MINUTE=100
ENABLE_QR_ATTENDANCE=true
ENABLE_QR_CHECKOUT=true
```

## References

- [HMAC-SHA256 Specification](https://tools.ietf.org/html/rfc2104)
- [Cryptographic Best Practices](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)
- [Environment Variable Security](https://12factor.net/config)
