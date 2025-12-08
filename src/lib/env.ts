/**
 * Environment configuration and validation
 * Centralizes all environment variable access with type safety and validation
 */

import { z } from 'zod';

// Environment validation schema
const envSchema = z.object({
    // Node environment
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

    // Database
    DATABASE_URL: z.string().url('Invalid database URL'),

    // Clerk Authentication
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().min(1, 'Clerk publishable key is required'),
    CLERK_SECRET_KEY: z.string().min(1, 'Clerk secret key is required'),
    CLERK_WEBHOOK_SIGNING_SECRET: z.string().optional(),

    // OpenAI Configuration
    OPENAI_API_KEY: z.string().min(1, 'OpenAI API key is required'),
    OPENAI_BASE_URL: z.string().url().default('https://api.openai.com/v1'),
    OPENAI_TIMEOUT: z.string().transform(Number).pipe(z.number().positive()).default('30000'),
    OPENAI_MAX_RETRIES: z.string().transform(Number).pipe(z.number().min(0).max(10)).default('3'),
    OPENAI_DEFAULT_MODEL: z.string().default('gpt-3.5-turbo'),
    OPENAI_REQUESTS_PER_MINUTE: z.string().transform(Number).pipe(z.number().positive()).default('60'),
    OPENAI_TOKENS_PER_MINUTE: z.string().transform(Number).pipe(z.number().positive()).default('90000'),

    // App Configuration
    NEXT_PUBLIC_APP_URL: z.string().url().optional(),
    NEXTAUTH_URL: z.string().url().optional(),

    // Optional services
    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: z.string().optional(),
    NEXT_PUBLIC_OPENCAGE_API_KEY: z.string().optional(),
    UPLOADTHING_SECRET: z.string().optional(),
    UPLOADTHING_TOKEN: z.string().optional(),

    // Email Configuration
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.string().transform(Number).pipe(z.number().positive()).optional(),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    FROM_EMAIL: z.string().email().optional(),

    // Razorpay Configuration
    RAZORPAY_KEY_ID: z.string().min(1, 'Razorpay Key ID is required'),
    RAZORPAY_KEY_SECRET: z.string().min(1, 'Razorpay Key Secret is required'),
    RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
    NEXT_PUBLIC_RAZORPAY_KEY_ID: z.string().optional(),

    // Feature Flags
    NEXT_PUBLIC_ENABLE_ANALYTICS: z.string().transform(val => val === 'true').default('false'),
    NEXT_PUBLIC_ENABLE_PAYMENTS: z.string().transform(val => val === 'true').default('true'),
    NEXT_PUBLIC_ENABLE_NOTIFICATIONS: z.string().transform(val => val === 'true').default('true'),
    NEXT_PUBLIC_ENABLE_DRAG_DROP_FEATURES: z.string().transform(val => val === 'true').default('false'),

    // QR Code Attendance System
    QR_CODE_SECRET: z.string().min(32, 'QR code secret must be at least 32 characters for security'),
    QR_CODE_DUPLICATE_WINDOW_HOURS: z.string().transform(Number).pipe(z.number().positive()).default('4'),
    QR_CODE_MAX_SCANS_PER_MINUTE: z.string().transform(Number).pipe(z.number().positive()).default('100'),
    ENABLE_QR_ATTENDANCE: z.string().transform(val => val === 'true').default('true'),
    ENABLE_QR_CHECKOUT: z.string().transform(val => val === 'true').default('true'),
});

// Validate environment variables
function validateEnv() {
    try {
        return envSchema.parse(process.env);
    } catch (error) {
        if (error instanceof z.ZodError) {
            const missingVars = error.errors.map(err => `${err.path.join('.')}: ${err.message}`);
            throw new Error(
                `Environment validation failed:\n${missingVars.join('\n')}\n\nPlease check your .env file and ensure all required variables are set.`
            );
        }
        throw error;
    }
}

// Export validated environment variables
export const env = validateEnv();

// OpenAI specific configuration
export const openaiConfig = {
    apiKey: env.OPENAI_API_KEY,
    baseURL: env.OPENAI_BASE_URL,
    timeout: env.OPENAI_TIMEOUT,
    maxRetries: env.OPENAI_MAX_RETRIES,
    defaultModel: env.OPENAI_DEFAULT_MODEL,
    rateLimits: {
        requestsPerMinute: env.OPENAI_REQUESTS_PER_MINUTE,
        tokensPerMinute: env.OPENAI_TOKENS_PER_MINUTE,
    },
} as const;

// Razorpay specific configuration
export const razorpayConfig = {
    keyId: env.RAZORPAY_KEY_ID,
    keySecret: env.RAZORPAY_KEY_SECRET,
    webhookSecret: env.RAZORPAY_WEBHOOK_SECRET,
    publicKeyId: env.NEXT_PUBLIC_RAZORPAY_KEY_ID || env.RAZORPAY_KEY_ID, // Fallback to server key for development
} as const;

// QR Code Attendance specific configuration
export const qrAttendanceConfig = {
    secret: env.QR_CODE_SECRET,
    duplicateWindowHours: env.QR_CODE_DUPLICATE_WINDOW_HOURS,
    maxScansPerMinute: env.QR_CODE_MAX_SCANS_PER_MINUTE,
    enabled: env.ENABLE_QR_ATTENDANCE,
    checkoutEnabled: env.ENABLE_QR_CHECKOUT,
} as const;

// Type exports for better TypeScript support
export type Environment = z.infer<typeof envSchema>;
export type OpenAIConfig = typeof openaiConfig;
export type RazorpayConfig = typeof razorpayConfig;
export type QRAttendanceConfig = typeof qrAttendanceConfig;