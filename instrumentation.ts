/**
 * Next.js Instrumentation
 * Runs once when the server starts up
 * Used for startup validation and initialization
 */

export async function register() {
    // Only run on server side
    if (typeof window === 'undefined') {
        // Dynamic import to avoid loading on client side
        const { validateStartupConfiguration } = await import('./src/lib/startup-validation');

        // Run startup validation
        await validateStartupConfiguration();
    }
}