/**
 * Development Utilities Integration
 * 
 * Provides a unified interface for all development environment utilities
 * including warning filtering, positioning validation, and notifications.
 */

export * from './console-filter';
export * from './dev-notifications';
export * from './positioning-utils';
export * from './warning-filter';

import {
    createWarningInterceptor,
    developmentWarningFilter,
    processConsoleWarning,
    type DevelopmentWarning
} from './warning-filter';

import {
    positioningValidator,
    startPositioningMonitoring,
    validateDocumentPositioning,
    type PositioningIssue
} from './positioning-utils';

import {
    devNotifications,
    notify,
    type DevNotification
} from './dev-notifications';

/**
 * Development environment configuration
 */
export interface DevEnvironmentConfig {
    enableWarningFilter: boolean;
    enablePositioningValidation: boolean;
    enableNotifications: boolean;
    enableConsoleInterceptor: boolean;
    enableAutoPositioningFix: boolean;
    notificationPosition: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
}

const DEFAULT_DEV_CONFIG: DevEnvironmentConfig = {
    enableWarningFilter: true,
    enablePositioningValidation: true,
    enableNotifications: true,
    enableConsoleInterceptor: true,
    enableAutoPositioningFix: true,
    notificationPosition: 'top-right',
};

/**
 * Development environment manager
 */
export class DevEnvironmentManager {
    private config: DevEnvironmentConfig;
    private initialized = false;

    constructor(config: Partial<DevEnvironmentConfig> = {}) {
        this.config = { ...DEFAULT_DEV_CONFIG, ...config };
    }

    /**
     * Initializes the development environment
     */
    initialize(): void {
        if (process.env.NODE_ENV !== 'development' || this.initialized) {
            return;
        }

        console.log('🔧 Initializing development environment utilities...');

        // Initialize warning filter and console interceptor
        if (this.config.enableWarningFilter && this.config.enableConsoleInterceptor) {
            createWarningInterceptor();
            console.log('✅ Warning filter and console interceptor enabled');
        }

        // Initialize positioning validation
        if (this.config.enablePositioningValidation) {
            this.initializePositioningValidation();
            console.log('✅ Positioning validation enabled');
        }

        // Initialize notifications
        if (this.config.enableNotifications) {
            devNotifications.updateConfig({
                position: this.config.notificationPosition,
            });
            console.log('✅ Development notifications enabled');
        }

        // Show initialization notification
        if (this.config.enableNotifications) {
            notify.info(
                'Development Environment Ready',
                'Console error management, positioning validation, and notifications are active',
                {
                    autoHide: true,
                    hideAfter: 3000,
                }
            );
        }

        this.initialized = true;
    }

    /**
     * Processes a console warning through the development system
     */
    processWarning(message: string, source?: string, stack?: string): void {
        if (process.env.NODE_ENV !== 'development') {
            return;
        }

        const processedWarning = processConsoleWarning(message, source, stack);

        if (processedWarning && this.config.enableNotifications) {
            this.showWarningNotification(processedWarning);
        }
    }

    /**
     * Validates positioning for an element and shows notifications
     */
    validateElementPositioning(element: Element): PositioningIssue[] {
        if (process.env.NODE_ENV !== 'development') {
            return [];
        }

        const issues = positioningValidator.validateElement(element);

        if (this.config.enableAutoPositioningFix) {
            const fixedIssues = positioningValidator.autoFixIssues(issues);

            if (fixedIssues.length > 0 && this.config.enableNotifications) {
                notify.info(
                    'Positioning Issues Auto-Fixed',
                    `Fixed ${fixedIssues.length} positioning issue(s) automatically`,
                    {
                        autoHide: true,
                        hideAfter: 2000,
                    }
                );
            }
        }

        // Show notifications for remaining issues
        if (this.config.enableNotifications) {
            issues.forEach(issue => {
                if (!issue.autoFixable || !this.config.enableAutoPositioningFix) {
                    notify.positioning(
                        issue.element,
                        issue.description,
                        issue.suggestion,
                        issue.autoFixable
                    );
                }
            });
        }

        return issues;
    }

    /**
     * Runs a comprehensive development environment check
     */
    runDevelopmentCheck(): {
        warnings: DevelopmentWarning[];
        positioningIssues: PositioningIssue[];
        notifications: DevNotification[];
    } {
        if (process.env.NODE_ENV !== 'development') {
            return { warnings: [], positioningIssues: [], notifications: [] };
        }

        console.group('🔍 Running Development Environment Check');

        // Validate document positioning
        const positioningIssues = validateDocumentPositioning();
        console.log(`Found ${positioningIssues.length} positioning issues`);

        // Get current notifications
        const notifications = devNotifications.getNotifications();
        console.log(`${notifications.length} active notifications`);

        // Get warning filter status
        const warningGroups = developmentWarningFilter.getGroupedWarnings();
        console.log(`${warningGroups.size} warning groups`);

        console.groupEnd();

        // Show summary notification
        if (this.config.enableNotifications) {
            const totalIssues = positioningIssues.length;

            if (totalIssues > 0) {
                notify.warning(
                    'Development Issues Detected',
                    `Found ${totalIssues} positioning issues that may need attention`,
                    {
                        autoHide: false,
                        action: {
                            label: 'View Details',
                            handler: () => {
                                console.group('📋 Development Issues Details');
                                console.log('Positioning Issues:', positioningIssues);
                                console.groupEnd();
                            },
                        },
                    }
                );
            } else {
                notify.info(
                    'Development Environment Clean',
                    'No critical issues detected in the current environment',
                    {
                        autoHide: true,
                        hideAfter: 3000,
                    }
                );
            }
        }

        return {
            warnings: [],
            positioningIssues,
            notifications,
        };
    }

    /**
     * Updates configuration
     */
    updateConfig(newConfig: Partial<DevEnvironmentConfig>): void {
        this.config = { ...this.config, ...newConfig };

        if (this.initialized) {
            // Re-initialize with new config
            this.initialized = false;
            this.initialize();
        }
    }

    /**
     * Gets current configuration
     */
    getConfig(): DevEnvironmentConfig {
        return { ...this.config };
    }

    /**
     * Initializes positioning validation with monitoring
     */
    private initializePositioningValidation(): void {
        // Start monitoring for positioning issues
        startPositioningMonitoring();

        // Run initial validation after DOM is ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                setTimeout(() => this.validateElementPositioning(document.body), 1000);
            });
        } else {
            setTimeout(() => this.validateElementPositioning(document.body), 1000);
        }
    }

    /**
     * Shows a notification for a development warning
     */
    private showWarningNotification(warning: DevelopmentWarning): void {
        const notificationMap: Record<string, () => string> = {
            'positioning': () => notify.positioning(
                document.body, // Fallback element
                warning.message,
                warning.suggestion || 'Check the console for more details'
            ),
            'development-key': () => notify.developmentKey(
                warning.source || 'Unknown Service',
                'development'
            ),
            'performance': () => notify.warning(
                'Performance Warning',
                warning.message,
                {
                    details: warning.suggestion,
                    autoHide: false,
                }
            ),
            'api-limit': () => notify.error(
                'API Limit Warning',
                warning.message,
                {
                    details: warning.suggestion,
                    autoHide: false,
                }
            ),
        };

        const showNotification = notificationMap[warning.type];
        if (showNotification) {
            showNotification();
        } else {
            // Default notification for unknown types
            notify.warning(
                'Development Warning',
                warning.message,
                {
                    details: warning.suggestion,
                    autoHide: warning.suppressible,
                }
            );
        }
    }
}

/**
 * Global development environment manager instance
 */
export const devEnvironment = new DevEnvironmentManager();

/**
 * Utility function to initialize development environment
 */
export function initializeDevelopmentEnvironment(config?: Partial<DevEnvironmentConfig>): void {
    if (config) {
        devEnvironment.updateConfig(config);
    }
    devEnvironment.initialize();
}

/**
 * Utility function to run development checks
 */
export function runDevCheck() {
    return devEnvironment.runDevelopmentCheck();
}

/**
 * Utility function to validate element positioning with notifications
 */
export function validateElementWithNotifications(element: Element) {
    return devEnvironment.validateElementPositioning(element);
}

/**
 * Auto-initialize in development mode when module is imported
 */
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
    // Initialize after a short delay to ensure DOM is ready
    setTimeout(() => {
        initializeDevelopmentEnvironment();
    }, 100);
}