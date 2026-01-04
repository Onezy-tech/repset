import { NextResponse } from 'next/server';

/**
 * Diagnostic endpoint to check if environment variables are loaded
 * DELETE THIS FILE after verification for security
 */
export async function GET() {
    const hasSecret = !!process.env.BIOMETRIC_WEBHOOK_SECRET;
    const secretLength = process.env.BIOMETRIC_WEBHOOK_SECRET?.length || 0;
    const secretValue = process.env.BIOMETRIC_WEBHOOK_SECRET;

    return NextResponse.json({
        biometricWebhookSecret: {
            isSet: hasSecret,
            length: secretLength,
            // Only show first/last 4 chars for security
            preview: hasSecret
                ? `${secretValue?.slice(0, 4)}...${secretValue?.slice(-4)}`
                : 'NOT SET',
            // Check for common issues
            hasWhitespace: secretValue ? /\s/.test(secretValue) : false,
            startsWithQuote: secretValue?.startsWith('"') || secretValue?.startsWith("'"),
            endsWithQuote: secretValue?.endsWith('"') || secretValue?.endsWith("'"),
        },
        allEnvVars: Object.keys(process.env).filter(key =>
            key.includes('BIOMETRIC') || key.includes('WEBHOOK')
        ),
        timestamp: new Date().toISOString(),
        nodeEnv: process.env.NODE_ENV
    });
}

/**
 * Test endpoint to simulate webhook call
 */
export async function POST(req: Request) {
    const secret = req.headers.get('x-webhook-secret');
    const expectedSecret = process.env.BIOMETRIC_WEBHOOK_SECRET;

    return NextResponse.json({
        receivedSecret: secret ? `${secret.slice(0, 4)}...${secret.slice(-4)} (${secret.length} chars)` : 'NULL',
        expectedSecret: expectedSecret ? `${expectedSecret.slice(0, 4)}...${expectedSecret.slice(-4)} (${expectedSecret.length} chars)` : 'NULL/UNDEFINED',
        match: secret === expectedSecret,
        receivedSecretFull: secret, // REMOVE THIS IN PRODUCTION
        expectedSecretFull: expectedSecret, // REMOVE THIS IN PRODUCTION
    });
}
