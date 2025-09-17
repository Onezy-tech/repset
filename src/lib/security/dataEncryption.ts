/**
 * Data Encryption Service
 * Implements requirement 10.4 - Add data encryption for sensitive subscription metadata
 */

import { logger } from "@/lib/logger";
import crypto from "crypto";

export interface EncryptionConfig {
    algorithm: string;
    keyLength: number;
    ivLength: number;
    tagLength: number;
}

export interface EncryptedData {
    encrypted: string;
    iv: string;
    tag: string;
    algorithm: string;
}

export interface SensitiveSubscriptionData {
    paymentMethodDetails?: {
        last4?: string;
        brand?: string;
        expiryMonth?: number;
        expiryYear?: number;
    };
    billingAddress?: {
        line1?: string;
        line2?: string;
        city?: string;
        state?: string;
        postalCode?: string;
        country?: string;
    };
    customerNotes?: string;
    internalNotes?: string;
    razorpayCustomerId?: string;
    razorpayPaymentMethodId?: string;
}

/**
 * Data Encryption Service Class
 * Provides AES-256-GCM encryption for sensitive subscription metadata
 */
export class DataEncryptionService {
    private config: EncryptionConfig;
    private encryptionKey: Buffer;

    constructor() {
        this.config = {
            algorithm: 'aes-256-gcm',
            keyLength: 32, // 256 bits
            ivLength: 16,  // 128 bits
            tagLength: 16  // 128 bits
        };

        this.encryptionKey = this.getEncryptionKey();
    }

    /**
     * Encrypt sensitive subscription data
     */
    encryptSubscriptionData(data: SensitiveSubscriptionData): EncryptedData {
        try {
            const plaintext = JSON.stringify(data);
            return this.encrypt(plaintext);
        } catch (error) {
            logger.error("Failed to encrypt subscription data", {
                error: error instanceof Error ? error.message : error
            });
            throw new Error("Encryption failed");
        }
    }

    /**
     * Decrypt sensitive subscription data
     */
    decryptSubscriptionData(encryptedData: EncryptedData): SensitiveSubscriptionData {
        try {
            const plaintext = this.decrypt(encryptedData);
            return JSON.parse(plaintext);
        } catch (error) {
            logger.error("Failed to decrypt subscription data", {
                error: error instanceof Error ? error.message : error
            });
            throw new Error("Decryption failed");
        }
    }

    /**
     * Encrypt arbitrary string data
     */
    encrypt(plaintext: string): EncryptedData {
        try {
            // Generate random IV for each encryption
            const iv = crypto.randomBytes(this.config.ivLength);

            // Create cipher
            const cipher = crypto.createCipheriv(this.config.algorithm, this.encryptionKey, iv) as crypto.CipherGCM;
            cipher.setAAD(Buffer.from('subscription-metadata')); // Additional authenticated data

            // Encrypt the data
            let encrypted = cipher.update(plaintext, 'utf8', 'hex');
            encrypted += cipher.final('hex');

            // Get authentication tag
            const tag = cipher.getAuthTag();

            return {
                encrypted,
                iv: iv.toString('hex'),
                tag: tag.toString('hex'),
                algorithm: this.config.algorithm
            };

        } catch (error) {
            logger.error("Encryption error", {
                error: error instanceof Error ? error.message : error
            });
            throw new Error("Failed to encrypt data");
        }
    }

    /**
     * Decrypt arbitrary string data
     */
    decrypt(encryptedData: EncryptedData): string {
        try {
            // Validate algorithm
            if (encryptedData.algorithm !== this.config.algorithm) {
                throw new Error("Unsupported encryption algorithm");
            }

            // Convert hex strings back to buffers
            const iv = Buffer.from(encryptedData.iv, 'hex');
            const tag = Buffer.from(encryptedData.tag, 'hex');

            // Create decipher
            const decipher = crypto.createDecipheriv(this.config.algorithm, this.encryptionKey, iv) as crypto.DecipherGCM;
            decipher.setAAD(Buffer.from('subscription-metadata'));
            decipher.setAuthTag(tag);

            // Decrypt the data
            let decrypted = decipher.update(encryptedData.encrypted, 'hex', 'utf8');
            decrypted += decipher.final('utf8');

            return decrypted;

        } catch (error) {
            logger.error("Decryption error", {
                error: error instanceof Error ? error.message : error
            });
            throw new Error("Failed to decrypt data");
        }
    }

    /**
     * Hash sensitive data for indexing (one-way)
     */
    hashForIndex(data: string): string {
        try {
            return crypto
                .createHash('sha256')
                .update(data)
                .update(this.encryptionKey)
                .digest('hex');
        } catch (error) {
            logger.error("Hashing error", {
                error: error instanceof Error ? error.message : error
            });
            throw new Error("Failed to hash data");
        }
    }

    /**
     * Mask sensitive data for logging
     */
    maskSensitiveData(data: SensitiveSubscriptionData): Partial<SensitiveSubscriptionData> {
        const masked: Partial<SensitiveSubscriptionData> = {};

        if (data.paymentMethodDetails) {
            masked.paymentMethodDetails = {
                last4: data.paymentMethodDetails.last4, // Keep last 4 digits
                brand: data.paymentMethodDetails.brand,
                expiryMonth: data.paymentMethodDetails.expiryMonth,
                expiryYear: data.paymentMethodDetails.expiryYear
            };
        }

        if (data.billingAddress) {
            masked.billingAddress = {
                city: data.billingAddress.city,
                state: data.billingAddress.state,
                country: data.billingAddress.country,
                // Mask sensitive address details
                line1: data.billingAddress.line1 ? '[MASKED]' : undefined,
                line2: data.billingAddress.line2 ? '[MASKED]' : undefined,
                postalCode: data.billingAddress.postalCode ? '[MASKED]' : undefined
            };
        }

        if (data.customerNotes) {
            masked.customerNotes = '[MASKED]';
        }

        if (data.internalNotes) {
            masked.internalNotes = '[MASKED]';
        }

        if (data.razorpayCustomerId) {
            masked.razorpayCustomerId = this.maskId(data.razorpayCustomerId);
        }

        if (data.razorpayPaymentMethodId) {
            masked.razorpayPaymentMethodId = this.maskId(data.razorpayPaymentMethodId);
        }

        return masked;
    }

    /**
     * Validate encrypted data structure
     */
    validateEncryptedData(data: any): data is EncryptedData {
        return (
            typeof data === 'object' &&
            typeof data.encrypted === 'string' &&
            typeof data.iv === 'string' &&
            typeof data.tag === 'string' &&
            typeof data.algorithm === 'string' &&
            data.algorithm === this.config.algorithm
        );
    }

    /**
     * Rotate encryption key (for key rotation policies)
     */
    rotateKey(newKey?: string): void {
        try {
            this.encryptionKey = newKey ?
                crypto.scryptSync(newKey, 'salt', this.config.keyLength) :
                crypto.randomBytes(this.config.keyLength);

            logger.info("Encryption key rotated successfully");
        } catch (error) {
            logger.error("Key rotation failed", {
                error: error instanceof Error ? error.message : error
            });
            throw new Error("Failed to rotate encryption key");
        }
    }

    /**
     * Get encryption key from environment or generate one
     */
    private getEncryptionKey(): Buffer {
        const keyFromEnv = process.env.SUBSCRIPTION_ENCRYPTION_KEY;

        if (keyFromEnv) {
            // Use provided key
            return crypto.scryptSync(keyFromEnv, 'salt', this.config.keyLength);
        }

        // In development, generate a key (not recommended for production)
        if (process.env.NODE_ENV === 'development') {
            logger.warn("Using generated encryption key - not suitable for production");
            return crypto.randomBytes(this.config.keyLength);
        }

        throw new Error("SUBSCRIPTION_ENCRYPTION_KEY environment variable is required in production");
    }

    /**
     * Mask ID strings for logging
     */
    private maskId(id: string): string {
        if (id.length <= 8) {
            return '[MASKED]';
        }
        return id.substring(0, 4) + '...' + id.substring(id.length - 4);
    }
}

/**
 * Utility functions for common encryption operations
 */
export class SubscriptionDataEncryption {
    private static instance: DataEncryptionService;

    static getInstance(): DataEncryptionService {
        if (!this.instance) {
            this.instance = new DataEncryptionService();
        }
        return this.instance;
    }

    /**
     * Encrypt subscription metadata for database storage
     */
    static encryptMetadata(metadata: SensitiveSubscriptionData): string {
        try {
            const encryptionService = this.getInstance();
            const encrypted = encryptionService.encryptSubscriptionData(metadata);
            return JSON.stringify(encrypted);
        } catch (error) {
            logger.error("Failed to encrypt subscription metadata", {
                error: error instanceof Error ? error.message : error
            });
            throw error;
        }
    }

    /**
     * Decrypt subscription metadata from database
     */
    static decryptMetadata(encryptedMetadata: string): SensitiveSubscriptionData {
        try {
            const encryptionService = this.getInstance();
            const encryptedData = JSON.parse(encryptedMetadata);

            if (!encryptionService.validateEncryptedData(encryptedData)) {
                throw new Error("Invalid encrypted data format");
            }

            return encryptionService.decryptSubscriptionData(encryptedData);
        } catch (error) {
            logger.error("Failed to decrypt subscription metadata", {
                error: error instanceof Error ? error.message : error
            });
            throw error;
        }
    }

    /**
     * Safely log subscription data with sensitive fields masked
     */
    static maskForLogging(metadata: SensitiveSubscriptionData): Partial<SensitiveSubscriptionData> {
        const encryptionService = this.getInstance();
        return encryptionService.maskSensitiveData(metadata);
    }
}

// Export singleton instance
export const dataEncryptionService = new DataEncryptionService();