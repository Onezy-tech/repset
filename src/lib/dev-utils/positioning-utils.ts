/**
 * CSS Positioning Validation and Correction Utilities
 * 
 * Provides utilities to detect and fix container positioning issues
 * that commonly cause scroll offset calculation problems.
 */

import React from 'react';

export interface PositioningIssue {
    element: Element;
    issue: PositioningIssueType;
    severity: 'low' | 'medium' | 'high';
    description: string;
    suggestion: string;
    autoFixable: boolean;
}

export type PositioningIssueType =
    | 'missing-relative-positioning'
    | 'overflow-hidden-on-scroll-container'
    | 'fixed-height-with-scroll'
    | 'nested-scroll-containers'
    | 'transform-affecting-positioning'
    | 'z-index-stacking-context'
    | 'absolute-positioning-without-context';

export interface PositioningValidationConfig {
    enableAutoFix: boolean;
    enableDevWarnings: boolean;
    checkScrollContainers: boolean;
    checkTransforms: boolean;
    checkZIndex: boolean;
}

const DEFAULT_CONFIG: PositioningValidationConfig = {
    enableAutoFix: true,
    enableDevWarnings: true,
    checkScrollContainers: true,
    checkTransforms: true,
    checkZIndex: true,
};

/**
 * Positioning validation and correction class
 */
export class PositioningValidator {
    private config: PositioningValidationConfig;
    private observedElements: Set<Element> = new Set();
    private mutationObserver?: MutationObserver;

    constructor(config: Partial<PositioningValidationConfig> = {}) {
        this.config = { ...DEFAULT_CONFIG, ...config };

        if (typeof window !== 'undefined' && this.config.enableDevWarnings) {
            this.initializeMutationObserver();
        }
    }

    /**
     * Validates positioning for a specific element
     */
    validateElement(element: Element): PositioningIssue[] {
        const issues: PositioningIssue[] = [];
        const computedStyle = window.getComputedStyle(element);

        // Check for missing relative positioning on scroll containers
        if (this.config.checkScrollContainers) {
            const scrollIssue = this.checkScrollContainerPositioning(element, computedStyle);
            if (scrollIssue) issues.push(scrollIssue);
        }

        // Check for transform-related positioning issues
        if (this.config.checkTransforms) {
            const transformIssue = this.checkTransformPositioning(element, computedStyle);
            if (transformIssue) issues.push(transformIssue);
        }

        // Check for z-index stacking context issues
        if (this.config.checkZIndex) {
            const zIndexIssue = this.checkZIndexStacking(element, computedStyle);
            if (zIndexIssue) issues.push(zIndexIssue);
        }

        // Check for absolute positioning without proper context
        const absoluteIssue = this.checkAbsolutePositioning(element, computedStyle);
        if (absoluteIssue) issues.push(absoluteIssue);

        // Check for nested scroll containers
        const nestedScrollIssue = this.checkNestedScrollContainers(element);
        if (nestedScrollIssue) issues.push(nestedScrollIssue);

        return issues;
    }

    /**
     * Validates positioning for all elements in the document
     */
    validateDocument(): PositioningIssue[] {
        const allIssues: PositioningIssue[] = [];
        const elements = document.querySelectorAll('*');

        elements.forEach(element => {
            const issues = this.validateElement(element);
            allIssues.push(...issues);
        });

        return allIssues;
    }

    /**
     * Automatically fixes positioning issues where possible
     */
    autoFixIssues(issues: PositioningIssue[]): PositioningIssue[] {
        if (!this.config.enableAutoFix) {
            return issues;
        }

        const fixedIssues: PositioningIssue[] = [];

        issues.forEach(issue => {
            if (issue.autoFixable) {
                const fixed = this.applyAutoFix(issue);
                if (fixed) {
                    fixedIssues.push(issue);
                }
            }
        });

        return fixedIssues;
    }

    /**
     * Starts monitoring elements for positioning issues
     */
    startMonitoring(container: Element = document.body): void {
        this.observedElements.add(container);

        if (this.mutationObserver) {
            this.mutationObserver.observe(container, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['style', 'class'],
            });
        }
    }

    /**
     * Stops monitoring for positioning issues
     */
    stopMonitoring(): void {
        if (this.mutationObserver) {
            this.mutationObserver.disconnect();
        }
        this.observedElements.clear();
    }

    /**
     * Checks scroll container positioning issues
     */
    private checkScrollContainerPositioning(
        element: Element,
        computedStyle: CSSStyleDeclaration
    ): PositioningIssue | null {
        const hasOverflow = computedStyle.overflow !== 'visible' ||
            computedStyle.overflowY !== 'visible' ||
            computedStyle.overflowX !== 'visible';

        if (!hasOverflow) return null;

        const position = computedStyle.position;
        const hasScrollableContent = element.scrollHeight > element.clientHeight ||
            element.scrollWidth > element.clientWidth;

        if (hasScrollableContent && position === 'static') {
            return {
                element,
                issue: 'missing-relative-positioning',
                severity: 'medium',
                description: 'Scroll container lacks proper positioning context',
                suggestion: 'Add position: relative to enable proper scroll offset calculations',
                autoFixable: true,
            };
        }

        if (hasScrollableContent && computedStyle.overflow === 'hidden') {
            return {
                element,
                issue: 'overflow-hidden-on-scroll-container',
                severity: 'high',
                description: 'Container has scrollable content but overflow is hidden',
                suggestion: 'Change overflow to auto or scroll to enable proper scrolling',
                autoFixable: true,
            };
        }

        return null;
    }

    /**
     * Checks transform-related positioning issues
     */
    private checkTransformPositioning(
        element: Element,
        computedStyle: CSSStyleDeclaration
    ): PositioningIssue | null {
        const transform = computedStyle.transform;
        const position = computedStyle.position;

        if (transform !== 'none' && position === 'static') {
            return {
                element,
                issue: 'transform-affecting-positioning',
                severity: 'medium',
                description: 'Element has transforms but no positioning context',
                suggestion: 'Add position: relative to create proper stacking context for transforms',
                autoFixable: true,
            };
        }

        return null;
    }

    /**
     * Checks z-index stacking context issues
     */
    private checkZIndexStacking(
        element: Element,
        computedStyle: CSSStyleDeclaration
    ): PositioningIssue | null {
        const zIndex = computedStyle.zIndex;
        const position = computedStyle.position;

        if (zIndex !== 'auto' && position === 'static') {
            return {
                element,
                issue: 'z-index-stacking-context',
                severity: 'low',
                description: 'Element has z-index but no positioning context',
                suggestion: 'Add position: relative to make z-index effective',
                autoFixable: true,
            };
        }

        return null;
    }

    /**
     * Checks absolute positioning without proper context
     */
    private checkAbsolutePositioning(
        element: Element,
        computedStyle: CSSStyleDeclaration
    ): PositioningIssue | null {
        if (computedStyle.position !== 'absolute') return null;

        let parent = element.parentElement;
        let hasPositionedParent = false;

        while (parent && parent !== document.body) {
            const parentStyle = window.getComputedStyle(parent);
            if (parentStyle.position !== 'static') {
                hasPositionedParent = true;
                break;
            }
            parent = parent.parentElement;
        }

        if (!hasPositionedParent) {
            return {
                element,
                issue: 'absolute-positioning-without-context',
                severity: 'high',
                description: 'Absolutely positioned element has no positioned parent',
                suggestion: 'Add position: relative to a parent container',
                autoFixable: false, // Requires manual decision on which parent to modify
            };
        }

        return null;
    }

    /**
     * Checks for nested scroll containers
     */
    private checkNestedScrollContainers(element: Element): PositioningIssue | null {
        const computedStyle = window.getComputedStyle(element);
        const hasOverflow = computedStyle.overflow !== 'visible' ||
            computedStyle.overflowY !== 'visible';

        if (!hasOverflow) return null;

        let parent = element.parentElement;
        while (parent && parent !== document.body) {
            const parentStyle = window.getComputedStyle(parent);
            const parentHasOverflow = parentStyle.overflow !== 'visible' ||
                parentStyle.overflowY !== 'visible';

            if (parentHasOverflow) {
                return {
                    element,
                    issue: 'nested-scroll-containers',
                    severity: 'medium',
                    description: 'Nested scroll containers can cause scroll calculation issues',
                    suggestion: 'Consider flattening scroll container hierarchy or using CSS containment',
                    autoFixable: false,
                };
            }
            parent = parent.parentElement;
        }

        return null;
    }

    /**
     * Applies automatic fixes for positioning issues
     */
    private applyAutoFix(issue: PositioningIssue): boolean {
        try {
            const element = issue.element as HTMLElement;

            switch (issue.issue) {
                case 'missing-relative-positioning':
                    element.style.position = 'relative';
                    return true;

                case 'overflow-hidden-on-scroll-container':
                    element.style.overflow = 'auto';
                    return true;

                case 'transform-affecting-positioning':
                    element.style.position = 'relative';
                    return true;

                case 'z-index-stacking-context':
                    element.style.position = 'relative';
                    return true;

                default:
                    return false;
            }
        } catch (error) {
            console.warn('Failed to apply positioning fix:', error);
            return false;
        }
    }

    /**
     * Initializes mutation observer for automatic monitoring
     */
    private initializeMutationObserver(): void {
        this.mutationObserver = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'childList') {
                    mutation.addedNodes.forEach((node) => {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            const element = node as Element;
                            const issues = this.validateElement(element);

                            if (issues.length > 0) {
                                this.reportPositioningIssues(issues);
                                this.autoFixIssues(issues);
                            }
                        }
                    });
                } else if (mutation.type === 'attributes') {
                    const element = mutation.target as Element;
                    const issues = this.validateElement(element);

                    if (issues.length > 0) {
                        this.reportPositioningIssues(issues);
                        this.autoFixIssues(issues);
                    }
                }
            });
        });
    }

    /**
     * Reports positioning issues to console in development mode
     */
    private reportPositioningIssues(issues: PositioningIssue[]): void {
        if (process.env.NODE_ENV !== 'development' || !this.config.enableDevWarnings) {
            return;
        }

        issues.forEach(issue => {
            const message = `[POSITIONING] ${issue.description}`;
            const suggestion = `💡 Suggestion: ${issue.suggestion}`;
            const autoFixInfo = issue.autoFixable ? '🔧 Auto-fixable' : '⚠️ Manual fix required';

            console.warn(`${message}\n  ${suggestion}\n  ${autoFixInfo}`, issue.element);
        });
    }
}

/**
 * Global positioning validator instance
 */
export const positioningValidator = new PositioningValidator();

/**
 * Utility function to validate and fix positioning for an element
 */
export function validateAndFixPositioning(element: Element): PositioningIssue[] {
    const issues = positioningValidator.validateElement(element);
    const fixedIssues = positioningValidator.autoFixIssues(issues);

    if (process.env.NODE_ENV === 'development' && issues.length > 0) {
        console.group('🔍 Positioning Validation Results');
        console.log(`Found ${issues.length} positioning issues`);
        console.log(`Auto-fixed ${fixedIssues.length} issues`);

        issues.forEach((issue, index) => {
            console.log(`${index + 1}. ${issue.description}`);
            console.log(`   Suggestion: ${issue.suggestion}`);
            console.log(`   Auto-fixable: ${issue.autoFixable ? 'Yes' : 'No'}`);
        });

        console.groupEnd();
    }

    return issues;
}

/**
 * Utility function to start monitoring positioning issues
 */
export function startPositioningMonitoring(container?: Element): void {
    if (process.env.NODE_ENV === 'development') {
        positioningValidator.startMonitoring(container);
    }
}

/**
 * Utility function to stop monitoring positioning issues
 */
export function stopPositioningMonitoring(): void {
    positioningValidator.stopMonitoring();
}

/**
 * Utility function to validate entire document positioning
 */
export function validateDocumentPositioning(): PositioningIssue[] {
    const issues = positioningValidator.validateDocument();
    const fixedIssues = positioningValidator.autoFixIssues(issues);

    if (process.env.NODE_ENV === 'development' && issues.length > 0) {
        console.group('📋 Document Positioning Validation');
        console.log(`Total issues found: ${issues.length}`);
        console.log(`Auto-fixed issues: ${fixedIssues.length}`);
        console.log(`Manual fixes needed: ${issues.length - fixedIssues.length}`);
        console.groupEnd();
    }

    return issues;
}

/**
 * React hook for positioning validation (if using React)
 */
export function usePositioningValidation(
    elementRef: React.RefObject<HTMLElement>,
    options: Partial<PositioningValidationConfig> = {}
) {
    const validator = new PositioningValidator(options);

    React.useEffect(() => {
        if (elementRef.current) {
            const issues = validator.validateElement(elementRef.current);
            validator.autoFixIssues(issues);

            if (options.enableDevWarnings && issues.length > 0) {
                console.warn('Positioning issues detected:', issues);
            }
        }
    }, [elementRef.current, validator, options.enableDevWarnings]);

    return {
        validateElement: (element: Element) => validator.validateElement(element),
        autoFixIssues: (issues: PositioningIssue[]) => validator.autoFixIssues(issues),
    };
}