/**
 * WhatsApp Service Module Exports
 * 
 * Central export point for all WhatsApp service components
 */

// Core Types and Interfaces
export * from './types';
export * from './whatsappServiceInterface';

// Services
export { WhatsAppConfigService } from './configService';
export { WhatsAppErrorHandler } from './errorHandler';
export { PhoneNumberService } from './phoneNumberService';
export { WhatsAppApiClient } from './whatsappApiClient';
export { WhatsAppService } from './whatsappService';
export { WhatsAppServiceFactory } from './whatsappServiceFactory';

// Encryption Service
export { decryptCredential, encryptCredential, generateEncryptionKey } from './credentialEncryption';
export type { EncryptedCredential } from './credentialEncryption';

// Credential Validation Service
export {
    REQUIRED_PERMISSIONS, validateAllCredentials, validatePhoneId,
    validateSystemUserToken, validateTokenPermissions, validateWABAId
} from './credentialValidation';
export type {
    CredentialValidationResult,
    PermissionValidationResult
} from './credentialValidation';

// Re-export commonly used types for convenience
export type {
    BulkMessageResults,
    MemberWithWhatsApp,
    WhatsAppConfig,
    WhatsAppConnectionStatus,
    WhatsAppCredentials,
    WhatsAppMessageRequest,
    WhatsAppMessageResult
} from './types';

export type {
    PhoneNumberFormatResult,
    ValidPhoneNumber
} from './phoneNumberService';
