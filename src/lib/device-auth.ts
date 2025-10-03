import crypto from 'crypto';

// Generate secure device credentials
export function generateDeviceCredentials(gymId: string) {
    const deviceId = `gym_${gymId}_bridge_${crypto.randomBytes(4).toString('hex')}`;
    const deviceKey = `sk_live_${crypto.randomBytes(32).toString('hex')}`; // 32-byte secure key

    return { deviceId, deviceKey };
}

// Hash device key for secure storage
export function hashDeviceKey(deviceKey: string): string {
    return crypto.createHash('sha256').update(deviceKey).digest('hex');
}

// Verify HMAC signature for device authentication
export function verifyDeviceSignature(
    method: string,
    path: string,
    body: string,
    signature: string,
    deviceKey: string
): boolean {
    try {
        const payload = method + path + body;
        const expectedSignature = crypto
            .createHmac('sha256', deviceKey)
            .update(payload)
            .digest('hex');

        return crypto.timingSafeEqual(
            Buffer.from(expectedSignature, 'hex'),
            Buffer.from(signature, 'hex')
        );
    } catch (error) {
        console.error('HMAC verification error:', error);
        return false;
    }
}

// Generate unique ID for various purposes
export function generateUniqueId(): string {
    return crypto.randomBytes(8).toString('hex');
}

// Generate secure key of specified length
export function generateSecureKey(bytes: number): string {
    return crypto.randomBytes(bytes).toString('hex');
}