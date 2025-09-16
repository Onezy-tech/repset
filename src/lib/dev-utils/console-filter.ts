/**
 * Development console filtering utilities
 * Helps reduce noise in development console while preserving important errors
 */

interface ConsoleFilterOptions {
    suppressReactDevTools?: boolean;
    suppressClerkDevWarnings?: boolean;
    suppressHMRMessages?: boolean;
    suppressWebpackMessages?: boolean;
    customFilters?: ((message: string) => boolean)[];
}

/**
 * Setup console filtering for development
 * This helps reduce noise while preserving important error messages
 */
export function setupDevelopmentConsoleFiltering(options: ConsoleFilterOptions = {}): void {
    if (process.env.NODE_ENV !== 'development' || typeof window === 'undefined') {
        return;
    }

    const {
        suppressReactDevTools = true,
        suppressClerkDevWarnings = true,
        suppressHMRMessages = true,
        suppressWebpackMessages = true,
        customFilters = []
    } = options;

    // Store original console methods
    const originalWarn = console.warn;
    const originalLog = console.log;
    const originalInfo = console.info;

    // Filter function
    const shouldSuppressMessage = (message: string): boolean => {
        // React DevTools
        if (suppressReactDevTools && message.includes('Download the React DevTools')) {
            return true;
        }

        // Clerk development warnings
        if (suppressClerkDevWarnings && (
            message.includes('Clerk has been loaded with development keys') ||
            message.includes('Development instances have strict usage limits')
        )) {
            return true;
        }

        // HMR messages
        if (suppressHMRMessages && (
            message.includes('[HMR]') ||
            message.includes('Hot Module Replacement')
        )) {
            return true;
        }

        // Webpack messages
        if (suppressWebpackMessages && (
            message.includes('[webpack]') ||
            message.includes('webpack-dev-server')
        )) {
            return true;
        }

        // Custom filters
        return customFilters.some(filter => filter(message));
    };

    // Override console.warn
    console.warn = (...args: any[]) => {
        const message = args.join(' ');
        if (!shouldSuppressMessage(message)) {
            originalWarn.apply(console, args);
        }
    };

    // Override console.log
    console.log = (...args: any[]) => {
        const message = args.join(' ');
        if (!shouldSuppressMessage(message)) {
            originalLog.apply(console, args);
        }
    };

    // Override console.info
    console.info = (...args: any[]) => {
        const message = args.join(' ');
        if (!shouldSuppressMessage(message)) {
            originalInfo.apply(console, args);
        }
    };

    console.log('🔇 Development console filtering enabled');
}

/**
 * Restore original console methods
 */
export function restoreConsole(): void {
    // This would require storing references to original methods
    // For now, just reload the page to restore
    if (process.env.NODE_ENV === 'development') {
        console.log('To restore console, reload the page');
    }
}

/**
 * Common development message filters
 */
export const commonDevFilters = {
    reactDevTools: (message: string) => message.includes('Download the React DevTools'),
    clerkWarnings: (message: string) =>
        message.includes('Clerk has been loaded with development keys') ||
        message.includes('Development instances have strict usage limits'),
    hmrMessages: (message: string) =>
        message.includes('[HMR]') || message.includes('Hot Module Replacement'),
    webpackMessages: (message: string) =>
        message.includes('[webpack]') || message.includes('webpack-dev-server'),
    nextjsWarnings: (message: string) =>
        message.includes('Warning: ') && message.includes('Next.js'),
};