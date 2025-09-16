import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    PositioningValidator,
    validateAndFixPositioning,
    validateDocumentPositioning,
    type PositioningIssue,
    type PositioningValidationConfig,
} from '../positioning-utils';

// Mock DOM environment
const mockElement = (styles: Partial<CSSStyleDeclaration> = {}) => {
    const element = document.createElement('div');

    // Mock getComputedStyle
    const originalGetComputedStyle = window.getComputedStyle;
    window.getComputedStyle = vi.fn().mockReturnValue({
        position: 'static',
        overflow: 'visible',
        overflowX: 'visible',
        overflowY: 'visible',
        transform: 'none',
        zIndex: 'auto',
        ...styles,
    });

    return { element, cleanup: () => { window.getComputedStyle = originalGetComputedStyle; } };
};

describe('PositioningValidator', () => {
    let validator: PositioningValidator;
    const originalEnv = process.env.NODE_ENV;

    beforeEach(() => {
        validator = new PositioningValidator();
        process.env.NODE_ENV = 'development';
    });

    afterEach(() => {
        process.env.NODE_ENV = originalEnv;
    });

    describe('validateElement', () => {
        it('should detect missing relative positioning on scroll containers', () => {
            const { element, cleanup } = mockElement({
                position: 'static',
                overflow: 'auto',
            });

            // Mock scrollable content
            Object.defineProperty(element, 'scrollHeight', { value: 200 });
            Object.defineProperty(element, 'clientHeight', { value: 100 });

            const issues = validator.validateElement(element);

            expect(issues).toHaveLength(1);
            expect(issues[0].issue).toBe('missing-relative-positioning');
            expect(issues[0].severity).toBe('medium');
            expect(issues[0].autoFixable).toBe(true);

            cleanup();
        });

        it('should detect overflow hidden on scroll containers', () => {
            const { element, cleanup } = mockElement({
                position: 'static',
                overflow: 'hidden',
            });

            // Mock scrollable content
            Object.defineProperty(element, 'scrollHeight', { value: 200 });
            Object.defineProperty(element, 'clientHeight', { value: 100 });

            const issues = validator.validateElement(element);

            expect(issues).toHaveLength(1);
            expect(issues[0].issue).toBe('overflow-hidden-on-scroll-container');
            expect(issues[0].severity).toBe('high');
            expect(issues[0].autoFixable).toBe(true);

            cleanup();
        });

        it('should detect transform without positioning context', () => {
            const { element, cleanup } = mockElement({
                position: 'static',
                transform: 'translateX(10px)',
            });

            const issues = validator.validateElement(element);

            expect(issues).toHaveLength(1);
            expect(issues[0].issue).toBe('transform-affecting-positioning');
            expect(issues[0].severity).toBe('medium');
            expect(issues[0].autoFixable).toBe(true);

            cleanup();
        });

        it('should detect z-index without positioning context', () => {
            const { element, cleanup } = mockElement({
                position: 'static',
                zIndex: '10',
            });

            const issues = validator.validateElement(element);

            expect(issues).toHaveLength(1);
            expect(issues[0].issue).toBe('z-index-stacking-context');
            expect(issues[0].severity).toBe('low');
            expect(issues[0].autoFixable).toBe(true);

            cleanup();
        });

        it('should detect absolute positioning without positioned parent', () => {
            const { element, cleanup } = mockElement({
                position: 'absolute',
            });

            // Mock parent chain with no positioned parents
            const parent = document.createElement('div');
            parent.appendChild(element);
            document.body.appendChild(parent);

            window.getComputedStyle = vi.fn().mockImplementation((el) => {
                if (el === element) {
                    return { position: 'absolute' };
                }
                return { position: 'static' };
            });

            const issues = validator.validateElement(element);

            expect(issues).toHaveLength(1);
            expect(issues[0].issue).toBe('absolute-positioning-without-context');
            expect(issues[0].severity).toBe('high');
            expect(issues[0].autoFixable).toBe(false);

            cleanup();
            document.body.removeChild(parent);
        });

        it('should not report issues for properly positioned elements', () => {
            const { element, cleanup } = mockElement({
                position: 'relative',
                overflow: 'auto',
                transform: 'translateX(10px)',
                zIndex: '10',
            });

            const issues = validator.validateElement(element);

            expect(issues).toHaveLength(0);

            cleanup();
        });
    });

    describe('autoFixIssues', () => {
        it('should fix missing relative positioning', () => {
            const element = document.createElement('div') as HTMLElement;
            const issue: PositioningIssue = {
                element,
                issue: 'missing-relative-positioning',
                severity: 'medium',
                description: 'Test issue',
                suggestion: 'Test suggestion',
                autoFixable: true,
            };

            const fixedIssues = validator.autoFixIssues([issue]);

            expect(fixedIssues).toHaveLength(1);
            expect(element.style.position).toBe('relative');
        });

        it('should fix overflow hidden issues', () => {
            const element = document.createElement('div') as HTMLElement;
            const issue: PositioningIssue = {
                element,
                issue: 'overflow-hidden-on-scroll-container',
                severity: 'high',
                description: 'Test issue',
                suggestion: 'Test suggestion',
                autoFixable: true,
            };

            const fixedIssues = validator.autoFixIssues([issue]);

            expect(fixedIssues).toHaveLength(1);
            expect(element.style.overflow).toBe('auto');
        });

        it('should not fix non-auto-fixable issues', () => {
            const element = document.createElement('div') as HTMLElement;
            const issue: PositioningIssue = {
                element,
                issue: 'absolute-positioning-without-context',
                severity: 'high',
                description: 'Test issue',
                suggestion: 'Test suggestion',
                autoFixable: false,
            };

            const fixedIssues = validator.autoFixIssues([issue]);

            expect(fixedIssues).toHaveLength(0);
        });

        it('should not fix issues when autoFix is disabled', () => {
            const config: Partial<PositioningValidationConfig> = {
                enableAutoFix: false,
            };
            validator = new PositioningValidator(config);

            const element = document.createElement('div') as HTMLElement;
            const issue: PositioningIssue = {
                element,
                issue: 'missing-relative-positioning',
                severity: 'medium',
                description: 'Test issue',
                suggestion: 'Test suggestion',
                autoFixable: true,
            };

            const fixedIssues = validator.autoFixIssues([issue]);

            expect(fixedIssues).toHaveLength(0);
            expect(element.style.position).toBe('');
        });
    });

    describe('validateDocument', () => {
        it('should validate all elements in document', () => {
            // Create test elements
            const element1 = document.createElement('div');
            const element2 = document.createElement('div');

            document.body.appendChild(element1);
            document.body.appendChild(element2);

            // Mock querySelectorAll
            const originalQuerySelectorAll = document.querySelectorAll;
            document.querySelectorAll = vi.fn().mockReturnValue([element1, element2]);

            // Mock getComputedStyle to return problematic styles
            window.getComputedStyle = vi.fn().mockReturnValue({
                position: 'static',
                transform: 'translateX(10px)',
                overflow: 'visible',
                overflowX: 'visible',
                overflowY: 'visible',
                zIndex: 'auto',
            });

            const issues = validator.validateDocument();

            expect(issues.length).toBeGreaterThan(0);

            // Cleanup
            document.querySelectorAll = originalQuerySelectorAll;
            document.body.removeChild(element1);
            document.body.removeChild(element2);
        });
    });
});

describe('validateAndFixPositioning', () => {
    const originalEnv = process.env.NODE_ENV;
    const originalConsole = console.group;

    beforeEach(() => {
        process.env.NODE_ENV = 'development';
        console.group = vi.fn();
        console.groupEnd = vi.fn();
        console.log = vi.fn();
    });

    afterEach(() => {
        process.env.NODE_ENV = originalEnv;
        console.group = originalConsole;
    });

    it('should validate and fix positioning issues', () => {
        const { element, cleanup } = mockElement({
            position: 'static',
            transform: 'translateX(10px)',
        });

        const issues = validateAndFixPositioning(element);

        expect(issues).toHaveLength(1);
        expect(issues[0].issue).toBe('transform-affecting-positioning');

        cleanup();
    });

    it('should log results in development mode', () => {
        const { element, cleanup } = mockElement({
            position: 'static',
            transform: 'translateX(10px)',
        });

        validateAndFixPositioning(element);

        expect(console.group).toHaveBeenCalledWith('🔍 Positioning Validation Results');

        cleanup();
    });
});

describe('validateDocumentPositioning', () => {
    const originalEnv = process.env.NODE_ENV;
    const originalConsole = console.group;

    beforeEach(() => {
        process.env.NODE_ENV = 'development';
        console.group = vi.fn();
        console.groupEnd = vi.fn();
        console.log = vi.fn();
    });

    afterEach(() => {
        process.env.NODE_ENV = originalEnv;
        console.group = originalConsole;
    });

    it('should validate document positioning and log results', () => {
        // Mock document.querySelectorAll
        const element = document.createElement('div');
        const originalQuerySelectorAll = document.querySelectorAll;
        document.querySelectorAll = vi.fn().mockReturnValue([element]);

        // Mock getComputedStyle
        window.getComputedStyle = vi.fn().mockReturnValue({
            position: 'static',
            transform: 'translateX(10px)',
            overflow: 'visible',
            overflowX: 'visible',
            overflowY: 'visible',
            zIndex: 'auto',
        });

        const issues = validateDocumentPositioning();

        expect(issues.length).toBeGreaterThan(0);
        expect(console.group).toHaveBeenCalledWith('📋 Document Positioning Validation');

        // Cleanup
        document.querySelectorAll = originalQuerySelectorAll;
    });
});