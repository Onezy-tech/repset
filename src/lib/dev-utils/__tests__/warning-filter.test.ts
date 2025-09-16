import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    WarningFilter,
    createWarningInterceptor,
    processConsoleWarning,
    type ConsoleWarning,
    type WarningFilterConfig,
} from '../warning-filter';

describe('WarningFilter', () => {
    let warningFilter: WarningFilter;

    beforeEach(() => {
        warningFilter = new WarningFilter();
    });

    describe('categorizeWarning', () => {
        it('should categorize positioning warnings correctly', () => {
            const warning: ConsoleWarning = {
                message: 'Container positioning issue with scroll offset',
                timestamp: new Date(),
            };

            const category = warningFilter.categorizeWarning(warning);
            expect(category.type).toBe('positioning');
            expect(category.severity).toBe('medium');
            expect(category.actionable).toBe(true);
        });

        it('should categorize development key warnings correctly', () => {
            const warning: ConsoleWarning = {
                message: 'Development key detected in production',
                timestamp: new Date(),
            };

            const category = warningFilter.categorizeWarning(warning);
            expect(category.type).toBe('development-key');
            expect(category.severity).toBe('low');
            expect(category.suppressible).toBe(true);
        });

        it('should categorize CSP violations correctly', () => {
            const warning: ConsoleWarning = {
                message: 'Content Security Policy violation detected',
                timestamp: new Date(),
            };

            const category = warningFilter.categorizeWarning(warning);
            expect(category.type).toBe('csp-violation');
            expect(category.severity).toBe('high');
            expect(category.suppressible).toBe(false);
        });

        it('should categorize unknown warnings as unknown type', () => {
            const warning: ConsoleWarning = {
                message: 'Some random warning message',
                timestamp: new Date(),
            };

            const category = warningFilter.categorizeWarning(warning);
            expect(category.type).toBe('unknown');
            expect(category.severity).toBe('low');
            expect(category.suppressible).toBe(true);
        });
    });

    describe('shouldSuppressWarning', () => {
        it('should suppress warnings with suppressed types', () => {
            const config: Partial<WarningFilterConfig> = {
                suppressedTypes: ['development-key'],
            };
            warningFilter = new WarningFilter(config);

            const warning: ConsoleWarning = {
                message: 'Development key warning',
                type: 'development-key',
                timestamp: new Date(),
            };

            expect(warningFilter.shouldSuppressWarning(warning)).toBe(true);
        });

        it('should suppress warnings with suppressed messages', () => {
            const warning: ConsoleWarning = {
                message: 'Warning: validateDOMNesting: <div> cannot appear as a child',
                timestamp: new Date(),
            };

            expect(warningFilter.shouldSuppressWarning(warning)).toBe(true);
        });

        it('should not suppress high severity warnings below threshold', () => {
            const config: Partial<WarningFilterConfig> = {
                severityThreshold: 'high',
            };
            warningFilter = new WarningFilter(config);

            const warning: ConsoleWarning = {
                message: 'High severity warning',
                severity: 'high',
                timestamp: new Date(),
            };

            expect(warningFilter.shouldSuppressWarning(warning)).toBe(false);
        });

        it('should suppress low severity warnings above threshold', () => {
            const config: Partial<WarningFilterConfig> = {
                severityThreshold: 'medium',
            };
            warningFilter = new WarningFilter(config);

            const warning: ConsoleWarning = {
                message: 'Low severity warning',
                severity: 'low',
                timestamp: new Date(),
            };

            expect(warningFilter.shouldSuppressWarning(warning)).toBe(true);
        });
    });

    describe('formatWarning', () => {
        it('should format warning with type, message, and suggestion', () => {
            const warning: ConsoleWarning = {
                message: 'Container positioning issue',
                source: 'component.tsx',
                timestamp: new Date(),
            };

            const formatted = warningFilter.formatWarning(warning);

            expect(formatted).toContain('[POSITIONING]');
            expect(formatted).toContain('Container positioning issue');
            expect(formatted).toContain('Source: component.tsx');
            expect(formatted).toContain('💡 Suggestion:');
        });

        it('should include suppressible information for suppressible warnings', () => {
            const warning: ConsoleWarning = {
                message: 'Development key detected',
                timestamp: new Date(),
            };

            const formatted = warningFilter.formatWarning(warning);

            expect(formatted).toContain('ℹ️  This warning can be suppressed');
        });
    });

    describe('groupWarning', () => {
        it('should group similar warnings', () => {
            const config: Partial<WarningFilterConfig> = {
                enableGrouping: true,
                maxGroupSize: 2,
            };
            warningFilter = new WarningFilter(config);

            const warning1: ConsoleWarning = {
                message: 'Similar warning message',
                timestamp: new Date(),
            };

            const warning2: ConsoleWarning = {
                message: 'Similar warning message',
                timestamp: new Date(),
            };

            const warning3: ConsoleWarning = {
                message: 'Similar warning message',
                timestamp: new Date(),
            };

            expect(warningFilter.groupWarning(warning1)).toBe(false);
            expect(warningFilter.groupWarning(warning2)).toBe(false);
            expect(warningFilter.groupWarning(warning3)).toBe(true); // Should be suppressed
        });

        it('should not group when grouping is disabled', () => {
            const config: Partial<WarningFilterConfig> = {
                enableGrouping: false,
            };
            warningFilter = new WarningFilter(config);

            const warning: ConsoleWarning = {
                message: 'Warning message',
                timestamp: new Date(),
            };

            expect(warningFilter.groupWarning(warning)).toBe(false);
        });
    });

    describe('suppressWarning', () => {
        it('should manually suppress warnings', () => {
            const warning: ConsoleWarning = {
                message: 'Manual suppress test',
                source: 'test.tsx',
                timestamp: new Date(),
            };

            expect(warningFilter.shouldSuppressWarning(warning)).toBe(false);

            warningFilter.suppressWarning(warning);

            expect(warningFilter.shouldSuppressWarning(warning)).toBe(true);
        });
    });

    describe('enhanceWarning', () => {
        it('should enhance warning with categorization data', () => {
            const warning: ConsoleWarning = {
                message: 'API rate limit exceeded',
                timestamp: new Date(),
            };

            const enhanced = warningFilter.enhanceWarning(warning);

            expect(enhanced.type).toBe('api-limit');
            expect(enhanced.severity).toBe('high');
            expect(enhanced.actionable).toBe(true);
            expect(enhanced.suggestion).toBeDefined();
        });
    });
});

describe('processConsoleWarning', () => {
    const originalEnv = process.env.NODE_ENV;

    beforeEach(() => {
        vi.clearAllMocks();
    });

    afterEach(() => {
        process.env.NODE_ENV = originalEnv;
    });

    it('should return null in production mode', () => {
        process.env.NODE_ENV = 'production';

        const result = processConsoleWarning('Test warning');
        expect(result).toBeNull();
    });

    it('should process warnings in development mode', () => {
        process.env.NODE_ENV = 'development';

        const result = processConsoleWarning('Container positioning issue');

        expect(result).not.toBeNull();
        expect(result?.type).toBe('positioning');
        expect(result?.message).toBe('Container positioning issue');
    });

    it('should return null for suppressed warnings', () => {
        process.env.NODE_ENV = 'development';

        const result = processConsoleWarning('Warning: validateDOMNesting');
        expect(result).toBeNull();
    });
});

describe('createWarningInterceptor', () => {
    const originalWarn = console.warn;
    const originalError = console.error;
    const originalEnv = process.env.NODE_ENV;

    beforeEach(() => {
        console.warn = vi.fn();
        console.error = vi.fn();
    });

    afterEach(() => {
        console.warn = originalWarn;
        console.error = originalError;
        process.env.NODE_ENV = originalEnv;
    });

    it('should not create interceptor in production mode', () => {
        process.env.NODE_ENV = 'production';

        createWarningInterceptor();

        // Console methods should remain unchanged
        expect(console.warn).toBe(originalWarn);
        expect(console.error).toBe(originalError);
    });

    it('should intercept console.warn in development mode', () => {
        process.env.NODE_ENV = 'development';

        createWarningInterceptor();

        console.warn('Test warning message');

        expect(console.warn).toHaveBeenCalled();
    });

    it('should intercept warning-like console.error messages', () => {
        process.env.NODE_ENV = 'development';

        createWarningInterceptor();

        console.error('Warning: This is a warning-like error');

        // Should be redirected to console.warn
        expect(console.warn).toHaveBeenCalled();
    });

    it('should pass through actual errors', () => {
        process.env.NODE_ENV = 'development';

        createWarningInterceptor();

        console.error('Actual error message');

        expect(console.error).toHaveBeenCalledWith('Actual error message');
    });
});