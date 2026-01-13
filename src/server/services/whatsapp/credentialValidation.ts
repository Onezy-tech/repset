/**
 * WhatsApp Credential Validation Service
 * 
 * Provides validation functions for Meta WhatsApp Business API credentials
 * Requirements: 2.2, 17.3
 */

/**
 * Credential validation result
 */
export interface CredentialValidationResult {
    valid: boolean;
    errors: string[];
}

/**
 * Permission validation result
 */
export interface PermissionValidationResult {
    valid: boolean;
    hasMessagingPermission: boolean;
    hasManagementPermission: boolean;
    errors: string[];
}

/**
 * Required permissions for System User Token
 */
export const REQUIRED_PERMISSIONS = {
    MESSAGING: 'whatsapp_business_messaging',
    MANAGEMENT: 'whatsapp_business_management',
} as const;

/**
 * Validate WABA_ID format
 * Requirements: 2.2
 * 
 * WABA_ID must be a 15-digit number
 * 
 * @param wabaId - WhatsApp Business Account ID to validate
 * @returns Validation result with errors if invalid
 * 
 * @example
 * ```typescript
 * const result = validateWABAId('123456789012345');
 * if (!result.valid) {
 *   console.error(result.errors);
 * }
 * ```
 */
export function validateWABAId(wabaId: string): CredentialValidationResult {
    const errors: string[] = [];

    if (!wabaId) {
        errors.push('WABA_ID is required');
        return { valid: false, errors };
    }

    if (typeof wabaId !== 'string') {
        errors.push('WABA_ID must be a string');
        return { valid: false, errors };
    }

    const trimmedWabaId = wabaId.trim();

    if (trimmedWabaId.length === 0) {
        errors.push('WABA_ID cannot be empty');
        return { valid: false, errors };
    }

    // WABA_ID must be exactly 15 digits
    if (!/^\d{15}$/.test(trimmedWabaId)) {
        errors.push('WABA_ID must be a 15-digit number');
    }

    return {
        valid: errors.length === 0,
        errors,
    };
}

/**
 * Validate Phone_ID format
 * Requirements: 2.2
 * 
 * Phone_ID must be a 15-digit number
 * 
 * @param phoneId - Phone Number ID to validate
 * @returns Validation result with errors if invalid
 * 
 * @example
 * ```typescript
 * const result = validatePhoneId('123456789012345');
 * if (!result.valid) {
 *   console.error(result.errors);
 * }
 * ```
 */
export function validatePhoneId(phoneId: string): CredentialValidationResult {
    const errors: string[] = [];

    if (!phoneId) {
        errors.push('Phone_ID is required');
        return { valid: false, errors };
    }

    if (typeof phoneId !== 'string') {
        errors.push('Phone_ID must be a string');
        return { valid: false, errors };
    }

    const trimmedPhoneId = phoneId.trim();

    if (trimmedPhoneId.length === 0) {
        errors.push('Phone_ID cannot be empty');
        return { valid: false, errors };
    }

    // Phone_ID must be exactly 15 digits
    if (!/^\d{15}$/.test(trimmedPhoneId)) {
        errors.push('Phone_ID must be a 15-digit number');
    }

    return {
        valid: errors.length === 0,
        errors,
    };
}

/**
 * Validate System_User_Token format
 * Requirements: 2.2
 * 
 * System_User_Token must be a non-empty string with minimum length
 * 
 * @param systemToken - System User Token to validate
 * @returns Validation result with errors if invalid
 * 
 * @example
 * ```typescript
 * const result = validateSystemUserToken('EAABsbCS1iHgBO...');
 * if (!result.valid) {
 *   console.error(result.errors);
 * }
 * ```
 */
export function validateSystemUserToken(systemToken: string): CredentialValidationResult {
    const errors: string[] = [];

    if (!systemToken) {
        errors.push('System_User_Token is required');
        return { valid: false, errors };
    }

    if (typeof systemToken !== 'string') {
        errors.push('System_User_Token must be a string');
        return { valid: false, errors };
    }

    const trimmedToken = systemToken.trim();

    if (trimmedToken.length === 0) {
        errors.push('System_User_Token cannot be empty');
        return { valid: false, errors };
    }

    // System User Tokens are typically long alphanumeric strings
    // Minimum length check (Meta tokens are usually 100+ characters)
    if (trimmedToken.length < 50) {
        errors.push('System_User_Token appears to be too short (minimum 50 characters)');
    }

    // Check for valid characters (alphanumeric, hyphens, underscores)
    if (!/^[A-Za-z0-9_-]+$/.test(trimmedToken)) {
        errors.push('System_User_Token contains invalid characters (only alphanumeric, hyphens, and underscores allowed)');
    }

    return {
        valid: errors.length === 0,
        errors,
    };
}

/**
 * Validate all Meta WhatsApp credentials together
 * Requirements: 2.2
 * 
 * @param wabaId - WhatsApp Business Account ID
 * @param phoneId - Phone Number ID
 * @param systemToken - System User Token
 * @returns Combined validation result
 * 
 * @example
 * ```typescript
 * const result = validateAllCredentials(wabaId, phoneId, token);
 * if (!result.valid) {
 *   console.error('Validation errors:', result.errors);
 * }
 * ```
 */
export function validateAllCredentials(
    wabaId: string,
    phoneId: string,
    systemToken: string
): CredentialValidationResult {
    const errors: string[] = [];

    const wabaResult = validateWABAId(wabaId);
    const phoneResult = validatePhoneId(phoneId);
    const tokenResult = validateSystemUserToken(systemToken);

    errors.push(...wabaResult.errors);
    errors.push(...phoneResult.errors);
    errors.push(...tokenResult.errors);

    return {
        valid: errors.length === 0,
        errors,
    };
}

/**
 * Validate System_User_Token permissions by checking with Meta API
 * Requirements: 17.3
 * 
 * This function makes an API call to Meta to verify the token has required permissions:
 * - whatsapp_business_messaging
 * - whatsapp_business_management
 * 
 * @param systemToken - System User Token to validate
 * @returns Permission validation result
 * 
 * @example
 * ```typescript
 * const result = await validateTokenPermissions('EAABsbCS1iHgBO...');
 * if (!result.valid) {
 *   console.error('Missing permissions:', result.errors);
 * }
 * ```
 */
export async function validateTokenPermissions(
    systemToken: string
): Promise<PermissionValidationResult> {
    const errors: string[] = [];
    let hasMessagingPermission = false;
    let hasManagementPermission = false;

    try {
        // First validate token format
        const formatResult = validateSystemUserToken(systemToken);
        if (!formatResult.valid) {
            return {
                valid: false,
                hasMessagingPermission: false,
                hasManagementPermission: false,
                errors: formatResult.errors,
            };
        }

        // Call Meta's debug_token endpoint to check permissions
        const url = `https://graph.facebook.com/v18.0/debug_token?input_token=${encodeURIComponent(systemToken)}&access_token=${encodeURIComponent(systemToken)}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
            },
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            errors.push(`Failed to validate token with Meta API: ${errorData.error?.message || response.statusText}`);
            return {
                valid: false,
                hasMessagingPermission: false,
                hasManagementPermission: false,
                errors,
            };
        }

        const data = await response.json();

        // Check if token is valid
        if (!data.data?.is_valid) {
            errors.push('System_User_Token is invalid or expired');
            return {
                valid: false,
                hasMessagingPermission: false,
                hasManagementPermission: false,
                errors,
            };
        }

        // Check for required permissions (scopes)
        const scopes: string[] = data.data?.scopes || [];

        hasMessagingPermission = scopes.includes(REQUIRED_PERMISSIONS.MESSAGING);
        hasManagementPermission = scopes.includes(REQUIRED_PERMISSIONS.MANAGEMENT);

        if (!hasMessagingPermission) {
            errors.push(`Token lacks required permission: ${REQUIRED_PERMISSIONS.MESSAGING}`);
        }

        if (!hasManagementPermission) {
            errors.push(`Token lacks required permission: ${REQUIRED_PERMISSIONS.MANAGEMENT}`);
        }

        return {
            valid: errors.length === 0,
            hasMessagingPermission,
            hasManagementPermission,
            errors,
        };
    } catch (error) {
        errors.push(
            error instanceof Error
                ? `Permission validation failed: ${error.message}`
                : 'Permission validation failed with unknown error'
        );

        return {
            valid: false,
            hasMessagingPermission: false,
            hasManagementPermission: false,
            errors,
        };
    }
}
