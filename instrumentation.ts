/**
 * Next.js Instrumentation
 * Runs once when the server starts up
 * Used for startup validation and initialization
 */

export async function register() {
    // Skip instrumentation entirely in Turbopack mode to avoid Edge Runtime conflicts
    if (process.env.TURBOPACK) {
        console.log('Instrumentation: Skipped in Turbopack mode');
        return;
    }

    // Only run on server side and in Node.js runtime (not Edge)
    if (typeof window === 'undefined' &&
        typeof process !== 'undefined' &&
        process.versions?.node) {
        try {
            // Dynamic import to avoid loading on client side or Edge runtime
            const { validateStartupConfiguration } = await import('./src/lib/startup-validation');
            const { initializeInstallationCommandJobs } = await import('./src/server/cron/scheduler');

            // Run startup validation
            await validateStartupConfiguration();

            // Initialize installation command background jobs
            initializeInstallationCommandJobs();
        } catch (error) {
            // Silently fail in Edge runtime or if modules aren't available
            console.log('Instrumentation skipped:', error instanceof Error ? error.message : 'Unknown error');
        }
    }
}