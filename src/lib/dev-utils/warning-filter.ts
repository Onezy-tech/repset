/**
 * Development Warning Filter System
 * 
 * Manages console warnings in development mode by categorizing, filtering,
 * and providing actionable feedback for developers.
 */

export type WarningType =
    | 'positioning'
    | 'development-key'
    | 'api-limit'
    | 'performance'
    | 'csp-violation'
    | 'timeout'
    | 'maps-api'
    | 'clerk'
    | 'unknown';

export type WarningSeverity = 'low' | 'medium' | 'high';

export interface ConsoleWarning {
    message: string;
    source?: string;
    stack?: string;
    timestamp: Date;
    type?: WarningType;
    severity?: WarningSeverity;
}

export interface DevelopmentWarning extends ConsoleWarning {
    type: WarningType;
    severity: WarningSeverity;
    actionable: boolean;
    suggestion?: string;
    suppressible: boolean;
}

export interface WarningCategory {
    type: WarningType;
    severity: WarningSeverity;
    actionable: boolean;
    suggestion?: string;
    suppressible: boolean;
}

export interface WarningFilterConfig {
    suppressedTypes: WarningType[];
    suppressedMessages: string[];
    severityThreshold: WarningSeverity;
    enableGrouping: boolean;
    maxGroupSize: number;
}

/**
 * Default configuration for warning filtering
 */
const DEFAULT_CONFIG: WarningFilterConfig = {
    suppressedTypes: [],
    suppressedMessages: [
        // Common React development warnings that are non-critical
        'Warning: validateDOMNesting',
        'Warning: Each child in a list should have a unique "key" prop',
        // Next.js development warnings
        'Fast Refresh had to perform a full reload',
        // Clerk development warnings
        'Clerk: Development keys detected',
    ],
    severityThreshold: 'low',
    enableGrouping: true,
    maxGroupSize: 5,
};

/**
 * Warning pattern matchers for categorization
 */
const WARNING_PATTERNS: Array<{
    pattern: RegExp;
    category: WarningCategory;
}> = [
        // Positioning warnings
        {
            pattern: /scroll.*offset|position.*relative|container.*positioning/i,
            category: {
                type: 'positioning',
                severity: 'medium',
                actionable: true,
                suggestion: 'Check CSS positioning properties and ensure containers have proper positioning context',
                suppressible: true,
            },
        },
        // Development key warnings
        {
            pattern: /development.*key|test.*key|demo.*key/i,
            category: {
                type: 'development-key',
                severity: 'low',
                actionable: true,
                suggestion: 'Replace development keys with production keys before deployment',
                suppressible: true,
            },
        },
        // API limit warnings
        {
            pattern: /api.*limit|rate.*limit|quota.*exceeded/i,
            category: {
                type: 'api-limit',
                severity: 'high',
                actionable: true,
                suggestion: 'Check API usage and consider implementing rate limiting or caching',
                suppressible: false,
            },
        },
        // Performance warnings
        {
            pattern: /performance|slow.*render|memory.*leak/i,
            category: {
                type: 'performance',
                severity: 'medium',
                actionable: true,
                suggestion: 'Review component rendering and optimize performance bottlenecks',
                suppressible: false,
            },
        },
        // CSP violations
        {
            pattern: /content.*security.*policy|csp.*violation/i,
            category: {
                type: 'csp-violation',
                severity: 'high',
                actionable: true,
                suggestion: 'Update CSP configuration to allow required resources',
                suppressible: false,
            },
        },
        // Timeout errors
        {
            pattern: /timeout|request.*timed.*out/i,
            category: {
                type: 'timeout',
                severity: 'medium',
                actionable: true,
                suggestion: 'Check network connectivity and consider increasing timeout values',
                suppressible: false,
            },
        },
        // Maps API errors
        {
            pattern: /maps.*api|google.*maps|ERR_BLOCKED_BY_CLIENT/i,
            category: {
                type: 'maps-api',
                severity: 'medium',
                actionable: true,
                suggestion: 'Verify Maps API configuration and CSP settings',
                suppressible: false,
            },
        },
        // Clerk warnings
        {
            pattern: /clerk/i,
            category: {
                type: 'clerk',
                severity: 'low',
                actionable: true,
                suggestion: 'Check Clerk configuration and API keys',
                suppressible: true,
            },
        },
    ];

/**
 * Warning filter class for managing development warnings
 */
export class WarningFilter {
    private config: WarningFilterConfig;
    private warningGroups: Map<string, ConsoleWarning[]> = new Map();
    private suppressedWarnings: Set<string> = new Set();

    constructor(config: Partial<WarningFilterConfig> = {}) {
        this.config = { ...DEFAULT_CONFIG, ...config };
    }

    /**
     * Determines if a warning should be suppressed
     */
    shouldSuppressWarning(warning: ConsoleWarning): boolean {
        // Check if warning type is suppressed
        if (warning.type && this.config.suppressedTypes.includes(warning.type)) {
            return true;
        }

        // Check if warning message matches suppressed patterns
        const isMessageSuppressed = this.config.suppressedMessages.some(
            suppressedMessage => warning.message.includes(suppressedMessage)
        );

        if (isMessageSuppressed) {
            return true;
        }

        // Check if warning has been manually suppressed
        const warningKey = this.getWarningKey(warning);
        if (this.suppressedWarnings.has(warningKey)) {
            return true;
        }

        // Check severity threshold
        if (warning.severity) {
            const severityOrder: WarningSeverity[] = ['low', 'medium', 'high'];
            const warningSeverityIndex = severityOrder.indexOf(warning.severity);
            const thresholdIndex = severityOrder.indexOf(this.config.severityThreshold);

            if (warningSeverityIndex < thresholdIndex) {
                return true;
            }
        }

        return false;
    }

    /**
     * Categorizes a warning by analyzing its content
     */
    categorizeWarning(warning: ConsoleWarning): WarningCategory {
        for (const { pattern, category } of WARNING_PATTERNS) {
            if (pattern.test(warning.message) ||
                (warning.source && pattern.test(warning.source))) {
                return category;
            }
        }

        // Default category for unknown warnings
        return {
            type: 'unknown',
            severity: 'low',
            actionable: false,
            suppressible: true,
        };
    }

    /**
     * Formats a warning with additional context and suggestions
     */
    formatWarning(warning: ConsoleWarning): string {
        const developmentWarning = this.enhanceWarning(warning);

        let formatted = `[${developmentWarning.type.toUpperCase()}] ${developmentWarning.message}`;

        if (developmentWarning.source) {
            formatted += `\n  Source: ${developmentWarning.source}`;
        }

        if (developmentWarning.suggestion) {
            formatted += `\n  💡 Suggestion: ${developmentWarning.suggestion}`;
        }

        if (developmentWarning.suppressible) {
            formatted += `\n  ℹ️  This warning can be suppressed in development mode`;
        }

        return formatted;
    }

    /**
     * Enhances a console warning with categorization and metadata
     */
    enhanceWarning(warning: ConsoleWarning): DevelopmentWarning {
        const category = this.categorizeWarning(warning);

        return {
            ...warning,
            type: category.type,
            severity: category.severity,
            actionable: category.actionable,
            suggestion: category.suggestion,
            suppressible: category.suppressible,
        };
    }

    /**
     * Groups similar warnings to reduce console noise
     */
    groupWarning(warning: ConsoleWarning): boolean {
        if (!this.config.enableGrouping) {
            return false;
        }

        const groupKey = this.getGroupKey(warning);
        const existingGroup = this.warningGroups.get(groupKey) || [];

        if (existingGroup.length >= this.config.maxGroupSize) {
            return true; // Suppress additional warnings in this group
        }

        existingGroup.push(warning);
        this.warningGroups.set(groupKey, existingGroup);

        return false;
    }

    /**
     * Manually suppress a warning
     */
    suppressWarning(warning: ConsoleWarning): void {
        const warningKey = this.getWarningKey(warning);
        this.suppressedWarnings.add(warningKey);
    }

    /**
     * Get grouped warnings summary
     */
    getGroupedWarnings(): Map<string, ConsoleWarning[]> {
        return new Map(this.warningGroups);
    }

    /**
     * Clear warning groups (useful for testing or reset)
     */
    clearGroups(): void {
        this.warningGroups.clear();
    }

    /**
     * Update filter configuration
     */
    updateConfig(newConfig: Partial<WarningFilterConfig>): void {
        this.config = { ...this.config, ...newConfig };
    }

    /**
     * Get current configuration
     */
    getConfig(): WarningFilterConfig {
        return { ...this.config };
    }

    /**
     * Generate a unique key for warning grouping
     */
    private getGroupKey(warning: ConsoleWarning): string {
        const category = this.categorizeWarning(warning);
        return `${category.type}:${warning.message.substring(0, 50)}`;
    }

    /**
     * Generate a unique key for warning identification
     */
    private getWarningKey(warning: ConsoleWarning): string {
        return `${warning.message}:${warning.source || 'unknown'}`;
    }
}

/**
 * Global warning filter instance for development mode
 */
export const developmentWarningFilter = new WarningFilter();

/**
 * Utility function to process console warnings in development mode
 */
export function processConsoleWarning(
    message: string,
    source?: string,
    stack?: string
): DevelopmentWarning | null {
    // Only process warnings in development mode
    if (process.env.NODE_ENV !== 'development') {
        return null;
    }

    const warning: ConsoleWarning = {
        message,
        source,
        stack,
        timestamp: new Date(),
    };

    // Check if warning should be suppressed
    if (developmentWarningFilter.shouldSuppressWarning(warning)) {
        return null;
    }

    // Check if warning should be grouped
    if (developmentWarningFilter.groupWarning(warning)) {
        return null;
    }

    // Return enhanced warning
    return developmentWarningFilter.enhanceWarning(warning);
}

/**
 * Utility function to create a console warning interceptor
 */
export function createWarningInterceptor() {
    if (process.env.NODE_ENV !== 'development') {
        return;
    }

    const originalWarn = console.warn;
    const originalError = console.error;

    console.warn = function (message: string, ...args: any[]) {
        const processedWarning = processConsoleWarning(message, 'console.warn');

        if (processedWarning) {
            originalWarn.call(console, developmentWarningFilter.formatWarning(processedWarning), ...args);
        }
    };

    console.error = function (message: string, ...args: any[]) {
        // Only intercept non-critical errors that look like warnings
        if (typeof message === 'string' &&
            (message.includes('Warning:') || message.includes('warning'))) {
            const processedWarning = processConsoleWarning(message, 'console.error');

            if (processedWarning) {
                originalWarn.call(console, developmentWarningFilter.formatWarning(processedWarning), ...args);
                return;
            }
        }

        // Pass through actual errors
        originalError.call(console, message, ...args);
    };
}
