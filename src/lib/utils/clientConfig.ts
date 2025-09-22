/**
 * Client-side configuration utility
 * Provides a reliable way to access environment variables on the client side
 */

interface ClientConfig {
    razorpay: {
        keyId: string | null;
        isConfigured: boolean;
    };
}

/**
 * Get client-side configuration
 * This function ensures environment variables are properly accessed on the client side
 */
export function getClientConfig(): ClientConfig {
    // Try multiple ways to get the Razorpay key
    let razorpayKeyId: string | null = null;

    // Method 1: Direct process.env access
    if (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_RAZORPAY_KEY_ID) {
        razorpayKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    }

    // Method 2: Check if it's available on window (for debugging)
    if (!razorpayKeyId && typeof window !== 'undefined') {
        // This is a fallback method - not recommended for production
        const windowEnv = (window as any).__NEXT_DATA__?.props?.pageProps?.env;
        if (windowEnv?.NEXT_PUBLIC_RAZORPAY_KEY_ID) {
            razorpayKeyId = windowEnv.NEXT_PUBLIC_RAZORPAY_KEY_ID;
        }
    }

    return {
        razorpay: {
            keyId: razorpayKeyId,
            isConfigured: !!razorpayKeyId && razorpayKeyId.startsWith('rzp_'),
        },
    };
}

/**
 * Get Razorpay configuration specifically
 */
export function getRazorpayClientConfig() {
    const config = getClientConfig();

    if (!config.razorpay.isConfigured) {
        throw new Error(
            'Razorpay is not properly configured. Please check your environment variables.'
        );
    }

    return {
        keyId: config.razorpay.keyId!,
    };
}

/**
 * Check if Razorpay is properly configured
 */
export function isRazorpayConfigured(): boolean {
    try {
        const config = getClientConfig();
        return config.razorpay.isConfigured;
    } catch {
        return false;
    }
}

/**
 * Log client configuration for debugging
 */
export function logClientConfig(): void {
    if (process.env.NODE_ENV !== 'development') {
        return;
    }

    const config = getClientConfig();

    console.group('🔧 Client Configuration');
    console.log('Razorpay Key ID:', config.razorpay.keyId ? `${config.razorpay.keyId.substring(0, 8)}...` : 'NOT_SET');
    console.log('Razorpay Configured:', config.razorpay.isConfigured);
    console.log('Environment Variables Available:', {
        NEXT_PUBLIC_RAZORPAY_KEY_ID: !!process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    });
    console.groupEnd();
}