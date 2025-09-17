/**
 * Webhook Security Service
 * Implements requirements 5.1, 10.1, 10.2, 10.3 - Secure webhook endpoint with signature verification
 */

import { logger } from "@/lib/logger";
import crypto from "crypto";

export interface WebhookSecurityConfig {
    secretKey: string;
    algorithm: string;
    tolerance: number; // Time tolerance in seconds for timestamp validation
}

export interface WebhookValidationResult {
    isValid: boolean;
    error?: string;
    timestamp?: number;
}

export interface SecurityEvent {
    type: 'INVALID_SIGNATURE' | 'TIMESTAMP_TOO_OLD' | 'MALFORMED_PAYLOAD' | 'SUSPICIOUS_ACTIVITY';
    source: string;
    details: Record<string, any>;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    ip?: string;
    userAgent?: string;
}

/**
 * Webhook Security Service Class
 * Provides comprehensive security validation for webhook endpoints
 */
export class WebhookSecurityService {
    private config: WebhookSecurityConfig;
    private suspiciousIPs: Map<string, { count: number; lastSeen: number }> = new Map();
    private readonly MAX_SUSPICIOUS_ATTEMPTS = 5;
    private readonly SUSPICIOUS_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

    constructor(config: WebhookSecurityConfig) {
        this.config = config;
    }

    /**
     * Verify webhook signature using HMAC-SHA256
     * Implements requirement 5.1 - Verify webhook authenticity
     */
    verifySignature(payload: string, signature: string, timestamp?: string): WebhookValidationResult {
        try {
            // Remove any prefix from signature (e.g., "sha256=")
            const cleanSignature = signature.replace(/^sha256=/, '');

            // Create expected signature
            let dataToSign = payload;
            if (timestamp) {
                dataToSign = `${timestamp}.${payload}`;
            }

            const expectedSignature = crypto
                .createHmac(this.config.algorithm, this.config.secretKey)
                .update(dataToSign, 'utf8')
                .digest('hex');

            // Use timing-safe comparison to prevent timing attacks
            const isValid = crypto.timingSafeEqual(
                Buffer.from(cleanSignature, 'hex'),
                Buffer.from(expectedSignature, 'hex')
            );

            if (!isValid) {
                logger.warn("Invalid webhook signature", {
                    expectedLength: expectedSignature.length,
                    receivedLength: cleanSignature.length,
                    payloadLength: payload.length
                });

                return {
                    isValid: false,
                    error: "Invalid signature"
                };
            }

            // Validate timestamp if provided
            if (timestamp) {
                const timestampValidation = this.validateTimestamp(parseInt(timestamp));
                if (!timestampValidation.isValid) {
                    return timestampValidation;
                }
            }

            return { isValid: true, timestamp: timestamp ? parseInt(timestamp) : undefined };

        } catch (error) {
            logger.error("Signature verification error", {
                error: error instanceof Error ? error.message : error
            });

            return {
                isValid: false,
                error: "Signature verification failed"
            };
        }
    }

    /**
     * Validate webhook timestamp to prevent replay attacks
     * Implements requirement 10.3 - Prevent replay attacks
     */
    private validateTimestamp(timestamp: number): WebhookValidationResult {
        const now = Math.floor(Date.now() / 1000);
        const age = now - timestamp;

        if (age > this.config.tolerance) {
            logger.warn("Webhook timestamp too old", {
                timestamp,
                now,
                age,
                tolerance: this.config.tolerance
            });

            return {
                isValid: false,
                error: "Timestamp too old"
            };
        }

        if (age < -this.config.tolerance) {
            logger.warn("Webhook timestamp in future", {
                timestamp,
                now,
                age,
                tolerance: this.config.tolerance
            });

            return {
                isValid: false,
                error: "Timestamp in future"
            };
        }

        return { isValid: true, timestamp };
    }

    /**
     * Validate webhook payload structure
     * Implements requirement 10.2 - Validate payload integrity
     */
    validatePayload(payload: any, requiredFields: string[]): WebhookValidationResult {
        try {
            if (!payload || typeof payload !== 'object') {
                return {
                    isValid: false,
                    error: "Invalid payload format"
                };
            }

            // Check required fields
            for (const field of requiredFields) {
                if (!(field in payload)) {
                    logger.warn("Missing required webhook field", {
                        field,
                        availableFields: Object.keys(payload)
                    });

                    return {
                        isValid: false,
                        error: `Missing required field: ${field}`
                    };
                }
            }

            // Validate payload size (prevent DoS attacks)
            const payloadSize = JSON.stringify(payload).length;
            const MAX_PAYLOAD_SIZE = 1024 * 1024; // 1MB

            if (payloadSize > MAX_PAYLOAD_SIZE) {
                logger.warn("Webhook payload too large", {
                    size: payloadSize,
                    maxSize: MAX_PAYLOAD_SIZE
                });

                return {
                    isValid: false,
                    error: "Payload too large"
                };
            }

            return { isValid: true };

        } catch (error) {
            logger.error("Payload validation error", {
                error: error instanceof Error ? error.message : error
            });

            return {
                isValid: false,
                error: "Payload validation failed"
            };
        }
    }

    /**
     * Track and detect suspicious activity
     * Implements requirement 10.4 - Monitor for suspicious patterns
     */
    trackSuspiciousActivity(ip: string, activityType: string): boolean {
        const now = Date.now();
        const existing = this.suspiciousIPs.get(ip);

        if (existing) {
            // Reset counter if outside window
            if (now - existing.lastSeen > this.SUSPICIOUS_WINDOW_MS) {
                this.suspiciousIPs.set(ip, { count: 1, lastSeen: now });
                return false;
            }

            // Increment counter
            existing.count++;
            existing.lastSeen = now;

            if (existing.count >= this.MAX_SUSPICIOUS_ATTEMPTS) {
                logger.error("Suspicious activity detected", {
                    ip,
                    activityType,
                    attempts: existing.count,
                    windowMs: this.SUSPICIOUS_WINDOW_MS
                });

                return true; // Suspicious activity detected
            }
        } else {
            this.suspiciousIPs.set(ip, { count: 1, lastSeen: now });
        }

        return false;
    }

    /**
     * Log security events for monitoring and alerting
     * Implements requirement 10.4 - Security event logging
     */
    async logSecurityEvent(event: SecurityEvent): Promise<void> {
        try {
            const securityLog = {
                id: this.generateSecurityEventId(),
                timestamp: new Date().toISOString(),
                type: event.type,
                source: event.source,
                severity: event.severity,
                details: event.details,
                ip: event.ip,
                userAgent: event.userAgent
            };

            // Log to application logs
            const logLevel = this.getLogLevelForSeverity(event.severity);
            logger[logLevel]("Security event detected", securityLog);

            // In production, you might want to:
            // 1. Send alerts for HIGH/CRITICAL events
            // 2. Store in a dedicated security events table
            // 3. Integrate with SIEM systems
            // 4. Trigger automated responses

            if (event.severity === 'CRITICAL' || event.severity === 'HIGH') {
                await this.handleHighSeverityEvent(securityLog);
            }

        } catch (error) {
            logger.error("Failed to log security event", {
                error: error instanceof Error ? error.message : error,
                eventType: event.type
            });
        }
    }

    /**
     * Handle high severity security events
     */
    private async handleHighSeverityEvent(securityLog: any): Promise<void> {
        try {
            // In production, implement:
            // 1. Real-time alerting (email, Slack, PagerDuty)
            // 2. Automatic IP blocking
            // 3. Rate limit adjustments
            // 4. Security team notifications

            logger.error("HIGH SEVERITY SECURITY EVENT", {
                ...securityLog,
                action: "IMMEDIATE_ATTENTION_REQUIRED"
            });

            // Example: Block IP for repeated violations
            if (securityLog.ip && securityLog.type === 'SUSPICIOUS_ACTIVITY') {
                await this.temporarilyBlockIP(securityLog.ip);
            }

        } catch (error) {
            logger.error("Failed to handle high severity event", {
                error: error instanceof Error ? error.message : error,
                securityLogId: securityLog.id
            });
        }
    }

    /**
     * Temporarily block an IP address
     */
    private async temporarilyBlockIP(ip: string): Promise<void> {
        try {
            // In production, implement actual IP blocking:
            // 1. Add to firewall rules
            // 2. Update load balancer configuration
            // 3. Add to rate limiter blacklist

            logger.warn("IP temporarily blocked", {
                ip,
                duration: "15 minutes",
                reason: "Suspicious activity"
            });

            // For now, just log the action
            // Implementation would depend on your infrastructure

        } catch (error) {
            logger.error("Failed to block IP", {
                error: error instanceof Error ? error.message : error,
                ip
            });
        }
    }

    /**
     * Generate unique security event ID
     */
    private generateSecurityEventId(): string {
        const timestamp = Date.now();
        const random = crypto.randomBytes(4).toString('hex');
        return `sec_${timestamp}_${random}`;
    }

    /**
     * Get appropriate log level for security event severity
     */
    private getLogLevelForSeverity(severity: string): 'debug' | 'info' | 'warn' | 'error' {
        switch (severity) {
            case 'LOW':
                return 'info';
            case 'MEDIUM':
                return 'warn';
            case 'HIGH':
            case 'CRITICAL':
                return 'error';
            default:
                return 'info';
        }
    }

    /**
     * Clean up old suspicious activity records
     */
    cleanupSuspiciousActivity(): void {
        const now = Date.now();
        for (const [ip, data] of this.suspiciousIPs.entries()) {
            if (now - data.lastSeen > this.SUSPICIOUS_WINDOW_MS) {
                this.suspiciousIPs.delete(ip);
            }
        }
    }
}

/**
 * Factory function to create webhook security service for Razorpay
 */
export function createRazorpayWebhookSecurity(): WebhookSecurityService {
    const secretKey = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!secretKey) {
        throw new Error("RAZORPAY_WEBHOOK_SECRET environment variable is required");
    }

    return new WebhookSecurityService({
        secretKey,
        algorithm: 'sha256',
        tolerance: 300 // 5 minutes tolerance for timestamp validation
    });
}

/**
 * Export singleton instance for Razorpay webhooks
 */
export const razorpayWebhookSecurity = createRazorpayWebhookSecurity();