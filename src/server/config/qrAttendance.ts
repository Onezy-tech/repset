/**
 * QR Attendance Configuration
 * 
 * Centralized configuration for QR code-based attendance system.
 * Uses environment variables with sensible defaults.
 */

import { qrAttendanceConfig } from '@/lib/env';

/**
 * QR Attendance Configuration Interface
 */
export interface QRAttendanceConfig {
    /** Secret key for HMAC signature generation (256-bit recommended) */
    secret: string;

    /** Duplicate check-in prevention window in hours (default: 4 for members) */
    duplicateWindowHours: number;

    /** Maximum QR code scans per minute per QR code (rate limiting) */
    maxScansPerMinute: number;

    /** Whether QR attendance feature is enabled */
    enabled: boolean;

    /** Whether QR checkout feature is enabled */
    checkoutEnabled: boolean;
}

/**
 * Get QR attendance configuration from environment variables
 */
export function getQRAttendanceConfig(): QRAttendanceConfig {
    return {
        secret: qrAttendanceConfig.secret,
        duplicateWindowHours: qrAttendanceConfig.duplicateWindowHours,
        maxScansPerMinute: qrAttendanceConfig.maxScansPerMinute,
        enabled: qrAttendanceConfig.enabled,
        checkoutEnabled: qrAttendanceConfig.checkoutEnabled,
    };
}

/**
 * Validate QR attendance configuration
 * Throws an error if configuration is invalid
 */
export function validateQRAttendanceConfig(): void {
    const config = getQRAttendanceConfig();

    if (!config.enabled) {
        return; // Skip validation if feature is disabled
    }

    if (!config.secret) {
        throw new Error('QR_CODE_SECRET is required when QR attendance is enabled');
    }

    if (config.secret.length < 32) {
        throw new Error('QR_CODE_SECRET must be at least 32 characters for security');
    }

    if (config.duplicateWindowHours < 1) {
        throw new Error('QR_CODE_DUPLICATE_WINDOW_HOURS must be at least 1 hour');
    }

    if (config.maxScansPerMinute < 1) {
        throw new Error('QR_CODE_MAX_SCANS_PER_MINUTE must be at least 1');
    }
}

/**
 * Check if QR attendance is enabled
 */
export function isQRAttendanceEnabled(): boolean {
    return getQRAttendanceConfig().enabled;
}

/**
 * Check if QR checkout is enabled
 */
export function isQRCheckoutEnabled(): boolean {
    return getQRAttendanceConfig().checkoutEnabled;
}

/**
 * Get duplicate check-in window in milliseconds
 */
export function getDuplicateWindowMs(): number {
    const config = getQRAttendanceConfig();
    return config.duplicateWindowHours * 60 * 60 * 1000;
}

/**
 * Get rate limit window in milliseconds (1 minute)
 */
export function getRateLimitWindowMs(): number {
    return 60 * 1000; // 1 minute
}

// Export the configuration as a singleton
export const qrConfig = getQRAttendanceConfig();
