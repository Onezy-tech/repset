# QR Code Service

This service handles QR code generation, verification, and management for the gym attendance system.

## Features

- **QR Code Generation**: Creates unique QR codes with HMAC-SHA256 signatures
- **Signature Verification**: Validates QR code authenticity using cryptographic signatures
- **Image Generation**: Generates QR code images in PNG and SVG formats
- **Statistics**: Provides detailed usage statistics with date range filtering
- **Security**: Implements timing-safe comparison to prevent timing attacks

## Usage

### Initialize the Service

```typescript
import { QRCodeService } from "@/server/services/qr";
import { prisma } from "@/db";

const qrCodeService = new QRCodeService(prisma);
```

### Generate a QR Code

```typescript
const qrCode = await qrCodeService.generateQRCode({
  gymId: "gym_123",
  name: "Main Entrance",
  description: "QR code for main entrance check-in",
  createdBy: "admin_user_id",
});

console.log(qrCode.code); // Unique code
console.log(qrCode.signature); // HMAC signature
```

### Verify QR Code Signature

```typescript
const isValid = qrCodeService.verifySignature(
  code,
  signature,
  gymId
);

if (!isValid) {
  throw new Error("Invalid QR code signature");
}
```

### Generate QR Code Images

```typescript
const url = `https://app.repset.com/qr/check-in?c=${code}&s=${signature}&g=${gymId}`;
const images = await qrCodeService.generateQRImages(url);

// images.pngDataUrl - PNG image as data URL
// images.svgDataUrl - SVG image as data URL
```

### Deactivate a QR Code

```typescript
await qrCodeService.deactivateQRCode(qrCodeId);
```

### Get QR Code Statistics

```typescript
// Get all-time statistics
const stats = await qrCodeService.getQRCodeStats(qrCodeId);

// Get statistics for a date range
const statsWithRange = await qrCodeService.getQRCodeStats(qrCodeId, {
  start: new Date("2024-01-01"),
  end: new Date("2024-12-31"),
});

console.log(stats.totalScans); // Total number of scans
console.log(stats.uniqueUsers); // Number of unique users
console.log(stats.scansByDate); // Scans grouped by date
console.log(stats.scansByUser); // Scans grouped by user
```

## Environment Variables

The service requires the following environment variable:

```env
QR_CODE_SECRET=<your-secret-key>
```

Generate a secure secret key using:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Security Features

1. **HMAC-SHA256 Signatures**: Each QR code includes a cryptographic signature to prevent forgery
2. **Timing-Safe Comparison**: Signature verification uses timing-safe comparison to prevent timing attacks
3. **Unique Code Generation**: Uses cryptographically secure random bytes for code generation

## Testing

Run the verification script to test the service:

```bash
npx tsx src/server/services/qr/qrCodeService.test.ts
```

## Requirements Covered

This implementation satisfies the following requirements:

- **2.1**: QR code generation interface for gym administrators
- **2.2**: Unique QR code creation with gym location identifier
- **2.3**: QR code encoding with verification token
- **2.4**: Downloadable QR codes in PNG and SVG formats
- **6.1**: Cryptographic signature in QR code data
- **6.2**: Signature verification before processing check-in
- **6.4**: Secure hashing algorithm (HMAC-SHA256)

## Next Steps

This service will be integrated with:

1. **AttendanceService**: For processing check-ins using QR codes
2. **Admin tRPC Router**: For QR code management endpoints
3. **Check-in tRPC Router**: For member/staff check-in endpoints
