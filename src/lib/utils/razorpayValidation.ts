/**
 * Razorpay Configuration Validation Utility
 * Helps validate and debug Razorpay configuration issues
 */

export interface RazorpayValidationResult {
    isValid: boolean;
    errors: string[];
    warnings: string[];
    config: {
        hasPublicKey: boolean;
        hasServerKey: boolean;
        hasWebhookSecret: boolean;
        publicKeyFormat: boolean;
        serverKeyFormat: boolean;
    };
}

/**
 * Validate Razorpay configuration on the client side
 */
export function validateClientRazorpayConfig(): RazorpayValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check if public key is available
    const publicKey = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const hasPublicKey = !!publicKey;

    if (!hasPublicKey) {
        errors.push("NEXT_PUBLIC_RAZORPAY_KEY_ID is not configured");
    }

    // Validate public key format
    const publicKeyFormat = hasPublicKey && publicKey!.startsWith('rzp_');
    if (hasPublicKey && !publicKeyFormat) {
        errors.push("NEXT_PUBLIC_RAZORPAY_KEY_ID has invalid format (should start with 'rzp_')");
    }

    // Check if Razorpay script is available
    if (typeof window !== 'undefined' && !window.Razorpay) {
        warnings.push("Razorpay SDK is not loaded yet");
    }

    return {
        isValid: errors.length === 0,
        errors,
        warnings,
        config: {
            hasPublicKey,
            hasServerKey: false, // Not available on client
            hasWebhookSecret: false, // Not available on client
            publicKeyFormat,
            serverKeyFormat: false, // Not available on client
        }
    };
}

/**
 * Validate Razorpay configuration on the server side
 */
export function validateServerRazorpayConfig(): RazorpayValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check server-side environment variables
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const publicKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

    const hasServerKey = !!keyId;
    const hasServerSecret = !!keySecret;
    const hasWebhookSecret = !!webhookSecret;
    const hasPublicKey = !!publicKeyId;

    // Validate required fields
    if (!hasServerKey) {
        errors.push("RAZORPAY_KEY_ID is not configured");
    }

    if (!hasServerSecret) {
        errors.push("RAZORPAY_KEY_SECRET is not configured");
    }

    if (!hasPublicKey) {
        errors.push("NEXT_PUBLIC_RAZORPAY_KEY_ID is not configured");
    }

    // Validate formats
    const serverKeyFormat = hasServerKey && keyId!.startsWith('rzp_');
    const publicKeyFormat = hasPublicKey && publicKeyId!.startsWith('rzp_');

    if (hasServerKey && !serverKeyFormat) {
        errors.push("RAZORPAY_KEY_ID has invalid format (should start with 'rzp_')");
    }

    if (hasPublicKey && !publicKeyFormat) {
        errors.push("NEXT_PUBLIC_RAZORPAY_KEY_ID has invalid format (should start with 'rzp_')");
    }

    // Check if public and server keys match
    if (hasServerKey && hasPublicKey && keyId !== publicKeyId) {
        warnings.push("RAZORPAY_KEY_ID and NEXT_PUBLIC_RAZORPAY_KEY_ID don't match");
    }

    if (!hasWebhookSecret) {
        warnings.push("RAZORPAY_WEBHOOK_SECRET is not configured (webhooks won't work)");
    }

    return {
        isValid: errors.length === 0,
        errors,
        warnings,
        config: {
            hasPublicKey,
            hasServerKey,
            hasWebhookSecret,
            publicKeyFormat,
            serverKeyFormat,
        }
    };
}

/**
 * Log Razorpay configuration status for debugging
 */
export function logRazorpayConfigStatus(isServer: boolean = false): void {
    const validation = isServer ? validateServerRazorpayConfig() : validateClientRazorpayConfig();

    console.group(`🔧 Razorpay Configuration (${isServer ? 'Server' : 'Client'})`);

    if (validation.isValid) {
        console.log("✅ Configuration is valid");
    } else {
        console.log("❌ Configuration has issues");
    }

    if (validation.errors.length > 0) {
        console.group("❌ Errors:");
        validation.errors.forEach(error => {
            if (process.env.NODE_ENV === "development") {
                console.error(`  • ${error}`);
            }
        });
        console.groupEnd();
    }

    if (validation.warnings.length > 0) {
        console.group("⚠️ Warnings:");
        validation.warnings.forEach(warning => console.warn(`  • ${warning}`));
        console.groupEnd();
    }

    console.group("📋 Configuration Status:");
    Object.entries(validation.config).forEach(([key, value]) => {
        const icon = value ? "✅" : "❌";
        console.log(`  ${icon} ${key}: ${value}`);
    });
    console.groupEnd();

    console.groupEnd();
}