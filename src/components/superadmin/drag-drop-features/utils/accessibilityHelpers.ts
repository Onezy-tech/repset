import { FeatureDefinition, PlatformPlan } from '@/types/dragDrop';

// ARIA label generators
export const ariaLabels = {
    // Feature-related labels
    feature: (feature: FeatureDefinition, isSelected: boolean = false, isAssigned: boolean = false) => {
        const parts = [
            `Feature: ${feature.name}`,
            feature.description ? `Description: ${feature.description}` : '',
            `Category: ${feature.category}`,
            `Tier requirement: ${feature.requiredPlanTier}`,
            feature.isCore ? 'Core feature' : '',
            isSelected ? 'Selected' : '',
            isAssigned ? 'Assigned to plan' : 'Not assigned',
        ].filter(Boolean);

        return parts.join(', ');
    },

    // Plan-related labels
    plan: (plan: PlatformPlan, featureCount: number = 0) => {
        return `Plan: ${plan.name}, Tier ${plan.tier}, ${featureCount} features assigned`;
    },

    // Drag and drop labels
    draggable: (itemName: string, itemType: 'feature' | 'plan') => {
        return `Draggable ${itemType}: ${itemName}. Use arrow keys to navigate, space to select, enter to edit.`;
    },

    dropZone: (planName: string, canDrop: boolean, reason?: string) => {
        if (canDrop) {
            return `Drop zone for ${planName}. Drop features here to assign them to this plan.`;
        } else {
            return `Drop zone for ${planName} is not available. ${reason || 'Cannot drop here.'}`;
        }
    },

    // Bulk operation labels
    bulkSelection: (selectedCount: number, totalCount: number) => {
        return `${selectedCount} of ${totalCount} features selected. Use Ctrl+A to select all, Ctrl+D to deselect all.`;
    },

    // Filter labels
    searchInput: (resultCount: number) => {
        return `Search features. ${resultCount} results found.`;
    },

    filterButton: (activeFilters: number) => {
        return `Filter features. ${activeFilters} filters active.`;
    },

    // Action labels
    assignButton: (featureName: string, planName: string) => {
        return `Assign ${featureName} to ${planName}`;
    },

    removeButton: (featureName: string, planName: string) => {
        return `Remove ${featureName} from ${planName}`;
    },

    editButton: (featureName: string) => {
        return `Edit ${featureName}`;
    },
};

// ARIA descriptions for complex interactions
export const ariaDescriptions = {
    dragAndDrop: 'Use mouse to drag and drop, or keyboard navigation with arrow keys and enter to assign features to plans.',

    featurePool: 'List of available features. Use arrow keys to navigate, space to select multiple features, enter to edit.',

    planDropZones: 'Plan containers where features can be assigned. Navigate with arrow keys, drop features with enter.',

    bulkOperations: 'Select multiple features and perform bulk operations. Use Ctrl+A to select all, then choose an action.',

    virtualScrolling: 'Large list with virtual scrolling for performance. Use Page Up/Down to navigate quickly.',

    keyboardShortcuts: 'Keyboard shortcuts available: Arrow keys for navigation, Space for selection, Enter for actions, Escape to clear.',
};

// Screen reader announcements
export const announcements = {
    featureSelected: (featureName: string) => `${featureName} selected`,
    featureDeselected: (featureName: string) => `${featureName} deselected`,
    featureAssigned: (featureName: string, planName: string) => `${featureName} assigned to ${planName}`,
    featureRemoved: (featureName: string, planName: string) => `${featureName} removed from ${planName}`,
    featureMoved: (featureName: string, fromPlan: string, toPlan: string) => `${featureName} moved from ${fromPlan} to ${toPlan}`,

    bulkOperationStarted: (operation: string, count: number) => `${operation} started for ${count} features`,
    bulkOperationCompleted: (successful: number, failed: number) => `Bulk operation completed. ${successful} successful, ${failed} failed`,

    filterApplied: (filterType: string, value: string) => `${filterType} filter applied: ${value}`,
    filterCleared: (filterType: string) => `${filterType} filter cleared`,

    searchResults: (count: number, term: string) => `${count} features found for "${term}"`,

    navigationMode: (mode: 'keyboard' | 'mouse') => `Navigation mode: ${mode}`,

    errorOccurred: (error: string) => `Error: ${error}`,
    operationSuccess: (operation: string) => `${operation} completed successfully`,
};

// Accessibility utilities
export const a11yUtils = {
    // Generate unique IDs for ARIA relationships
    generateId: (prefix: string, suffix?: string) => {
        const timestamp = Date.now();
        const random = Math.random().toString(36).substr(2, 9);
        return `${prefix}-${timestamp}-${random}${suffix ? `-${suffix}` : ''}`;
    },

    // Create ARIA live region
    createLiveRegion: (politeness: 'polite' | 'assertive' = 'polite') => {
        const liveRegion = document.createElement('div');
        liveRegion.setAttribute('aria-live', politeness);
        liveRegion.setAttribute('aria-atomic', 'true');
        liveRegion.className = 'sr-only';
        liveRegion.style.cssText = `
            position: absolute !important;
            left: -10000px !important;
            width: 1px !important;
            height: 1px !important;
            overflow: hidden !important;
        `;
        document.body.appendChild(liveRegion);
        return liveRegion;
    },

    // Announce to screen readers
    announce: (message: string, element?: HTMLElement) => {
        if (element) {
            element.textContent = message;
            // Clear after delay to allow for new announcements
            setTimeout(() => {
                element.textContent = '';
            }, 1000);
        }
    },

    // Focus management
    focusElement: (element: HTMLElement | null, options?: FocusOptions) => {
        if (element) {
            element.focus(options);
        }
    },

    // Trap focus within container
    trapFocus: (container: HTMLElement) => {
        const focusableElements = container.querySelectorAll(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const firstElement = focusableElements[0] as HTMLElement;
        const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Tab') {
                if (e.shiftKey) {
                    if (document.activeElement === firstElement) {
                        e.preventDefault();
                        lastElement.focus();
                    }
                } else {
                    if (document.activeElement === lastElement) {
                        e.preventDefault();
                        firstElement.focus();
                    }
                }
            }
        };

        container.addEventListener('keydown', handleKeyDown);

        // Focus first element
        firstElement?.focus();

        // Return cleanup function
        return () => {
            container.removeEventListener('keydown', handleKeyDown);
        };
    },

    // Check if element is visible to screen readers
    isVisibleToScreenReader: (element: HTMLElement) => {
        const style = window.getComputedStyle(element);
        return !(
            style.display === 'none' ||
            style.visibility === 'hidden' ||
            style.opacity === '0' ||
            element.hasAttribute('aria-hidden') && element.getAttribute('aria-hidden') === 'true'
        );
    },

    // Get accessible name for element
    getAccessibleName: (element: HTMLElement) => {
        // Check aria-label first
        const ariaLabel = element.getAttribute('aria-label');
        if (ariaLabel) return ariaLabel;

        // Check aria-labelledby
        const labelledBy = element.getAttribute('aria-labelledby');
        if (labelledBy) {
            const labelElement = document.getElementById(labelledBy);
            if (labelElement) return labelElement.textContent || '';
        }

        // Check associated label
        if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA' || element.tagName === 'SELECT') {
            const id = element.getAttribute('id');
            if (id) {
                const label = document.querySelector(`label[for="${id}"]`);
                if (label) return label.textContent || '';
            }
        }

        // Fall back to text content
        return element.textContent || '';
    },

    // Validate ARIA attributes
    validateAria: (element: HTMLElement) => {
        const issues: string[] = [];

        // Check for required ARIA attributes based on role
        const role = element.getAttribute('role');
        if (role) {
            switch (role) {
                case 'button':
                    if (!element.hasAttribute('aria-label') && !element.textContent?.trim()) {
                        issues.push('Button role requires accessible name');
                    }
                    break;
                case 'listbox':
                    if (!element.hasAttribute('aria-label') && !element.hasAttribute('aria-labelledby')) {
                        issues.push('Listbox role requires accessible name');
                    }
                    break;
                case 'option':
                    if (!element.hasAttribute('aria-selected')) {
                        issues.push('Option role requires aria-selected attribute');
                    }
                    break;
            }
        }

        // Check for invalid ARIA attribute values
        const ariaSelected = element.getAttribute('aria-selected');
        if (ariaSelected && !['true', 'false'].includes(ariaSelected)) {
            issues.push('aria-selected must be "true" or "false"');
        }

        const ariaExpanded = element.getAttribute('aria-expanded');
        if (ariaExpanded && !['true', 'false'].includes(ariaExpanded)) {
            issues.push('aria-expanded must be "true" or "false"');
        }

        return issues;
    },
};

// High contrast mode detection and utilities
export const highContrastUtils = {
    // Detect if high contrast mode is active
    isHighContrastMode: () => {
        // Create a test element to detect high contrast mode
        const testElement = document.createElement('div');
        testElement.style.cssText = `
            position: absolute;
            left: -9999px;
            background-color: rgb(31, 32, 33);
            color: rgb(255, 255, 255);
        `;
        document.body.appendChild(testElement);

        const computedStyle = window.getComputedStyle(testElement);
        const isHighContrast = computedStyle.backgroundColor !== 'rgb(31, 32, 33)';

        document.body.removeChild(testElement);
        return isHighContrast;
    },

    // Apply high contrast styles
    applyHighContrastStyles: (element: HTMLElement) => {
        if (highContrastUtils.isHighContrastMode()) {
            element.classList.add('high-contrast');
        }
    },

    // Get high contrast color scheme
    getHighContrastColors: () => ({
        background: 'ButtonFace',
        text: 'ButtonText',
        border: 'ButtonText',
        focus: 'Highlight',
        focusText: 'HighlightText',
        disabled: 'GrayText',
    }),
};

// Reduced motion utilities
export const reducedMotionUtils = {
    // Check if user prefers reduced motion
    prefersReducedMotion: () => {
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    },

    // Apply reduced motion styles
    applyReducedMotion: (element: HTMLElement) => {
        if (reducedMotionUtils.prefersReducedMotion()) {
            element.style.transition = 'none';
            element.style.animation = 'none';
        }
    },

    // Get safe animation duration
    getSafeAnimationDuration: (defaultDuration: number) => {
        return reducedMotionUtils.prefersReducedMotion() ? 0 : defaultDuration;
    },
};

// Color contrast utilities
export const contrastUtils = {
    // Calculate relative luminance
    getRelativeLuminance: (r: number, g: number, b: number) => {
        const [rs, gs, bs] = [r, g, b].map(c => {
            c = c / 255;
            return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * (rs ?? 0) + 0.7152 * (gs ?? 0) + 0.0722 * (bs ?? 0);
    },

    // Calculate contrast ratio
    getContrastRatio: (color1: [number, number, number], color2: [number, number, number]) => {
        const l1 = contrastUtils.getRelativeLuminance(...color1);
        const l2 = contrastUtils.getRelativeLuminance(...color2);
        const lighter = Math.max(l1, l2);
        const darker = Math.min(l1, l2);
        return (lighter + 0.05) / (darker + 0.05);
    },

    // Check if contrast meets WCAG standards
    meetsWCAGStandards: (
        color1: [number, number, number],
        color2: [number, number, number],
        level: 'AA' | 'AAA' = 'AA',
        size: 'normal' | 'large' = 'normal'
    ) => {
        const ratio = contrastUtils.getContrastRatio(color1, color2);

        if (level === 'AAA') {
            return size === 'large' ? ratio >= 4.5 : ratio >= 7;
        } else {
            return size === 'large' ? ratio >= 3 : ratio >= 4.5;
        }
    },
};