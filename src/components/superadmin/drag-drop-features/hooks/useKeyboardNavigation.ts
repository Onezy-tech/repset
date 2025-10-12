"use client"

import { FeatureDefinition, PlatformPlan } from '@/types/dragDrop';
import { useCallback, useEffect, useRef, useState } from 'react';

interface KeyboardNavigationState {
    focusedItemId: string | null;
    focusedItemType: 'feature' | 'plan' | 'action' | null;
    focusedIndex: number;
    isNavigating: boolean;
}

interface UseKeyboardNavigationProps {
    features: FeatureDefinition[];
    plans: PlatformPlan[];
    selectedFeatures: string[];
    onFeatureSelect: (featureId: string) => void;
    onFeatureAssign: (featureId: string, planId: string) => Promise<void>;
    onFeatureRemove: (featureId: string, planId: string) => Promise<void>;
    onFeatureEdit?: (feature: FeatureDefinition) => void;
    onBulkSelectAll?: () => void;
    onBulkSelectNone?: () => void;
    enabled?: boolean;
}

interface UseKeyboardNavigationReturn {
    focusedItemId: string | null;
    focusedItemType: 'feature' | 'plan' | 'action' | null;
    focusedIndex: number;
    isNavigating: boolean;
    handleKeyDown: (event: KeyboardEvent) => void;
    setFocusedItem: (id: string | null, type: 'feature' | 'plan' | 'action' | null, index?: number) => void;
    getFocusProps: (id: string, type: 'feature' | 'plan' | 'action', index: number) => {
        tabIndex: number;
        'aria-selected'?: boolean;
        'data-focused': boolean;
        onFocus: () => void;
        onBlur: () => void;
    };
    announceAction: (message: string) => void;
}

// Keyboard shortcuts configuration
const KEYBOARD_SHORTCUTS = {
    // Navigation
    ARROW_UP: 'ArrowUp',
    ARROW_DOWN: 'ArrowDown',
    ARROW_LEFT: 'ArrowLeft',
    ARROW_RIGHT: 'ArrowRight',
    HOME: 'Home',
    END: 'End',
    PAGE_UP: 'PageUp',
    PAGE_DOWN: 'PageDown',

    // Selection
    SPACE: ' ',
    ENTER: 'Enter',
    ESCAPE: 'Escape',

    // Bulk operations
    SELECT_ALL: 'a',
    DESELECT_ALL: 'd',

    // Actions
    EDIT: 'e',
    DELETE: 'Delete',
    ASSIGN: 'Enter',

    // Modifiers
    CTRL: 'Control',
    SHIFT: 'Shift',
    ALT: 'Alt',
} as const;

export function useKeyboardNavigation({
    features,
    plans,
    selectedFeatures,
    onFeatureSelect,
    onFeatureAssign,
    onFeatureRemove,
    onFeatureEdit,
    onBulkSelectAll,
    onBulkSelectNone,
    enabled = true,
}: UseKeyboardNavigationProps): UseKeyboardNavigationReturn {
    const [navigationState, setNavigationState] = useState<KeyboardNavigationState>({
        focusedItemId: null,
        focusedItemType: null,
        focusedIndex: 0,
        isNavigating: false,
    });

    const announcementRef = useRef<HTMLDivElement>(null);
    const lastAnnouncementRef = useRef<string>('');

    // Create live region for screen reader announcements
    useEffect(() => {
        if (!announcementRef.current) {
            const liveRegion = document.createElement('div');
            liveRegion.setAttribute('aria-live', 'polite');
            liveRegion.setAttribute('aria-atomic', 'true');
            liveRegion.setAttribute('class', 'sr-only');
            liveRegion.style.position = 'absolute';
            liveRegion.style.left = '-10000px';
            liveRegion.style.width = '1px';
            liveRegion.style.height = '1px';
            liveRegion.style.overflow = 'hidden';
            document.body.appendChild(liveRegion);
            (announcementRef as React.MutableRefObject<HTMLDivElement | null>).current = liveRegion;
        }

        return () => {
            if (announcementRef.current && document.body.contains(announcementRef.current)) {
                document.body.removeChild(announcementRef.current);
            }
        };
    }, []);

    // Announce actions to screen readers
    const announceAction = useCallback((message: string) => {
        if (announcementRef.current && message !== lastAnnouncementRef.current) {
            announcementRef.current.textContent = message;
            lastAnnouncementRef.current = message;

            // Clear after a delay to allow for new announcements
            setTimeout(() => {
                if (announcementRef.current) {
                    announcementRef.current.textContent = '';
                }
                lastAnnouncementRef.current = '';
            }, 1000);
        }
    }, []);

    // Set focused item
    const setFocusedItem = useCallback((
        id: string | null,
        type: 'feature' | 'plan' | 'action' | null,
        index: number = 0
    ) => {
        setNavigationState(prev => ({
            ...prev,
            focusedItemId: id,
            focusedItemType: type,
            focusedIndex: index,
            isNavigating: true,
        }));

        // Announce focus change
        if (id && type) {
            let announcement = '';
            if (type === 'feature') {
                const feature = features.find(f => f.id === id);
                if (feature) {
                    const isSelected = selectedFeatures.includes(id);
                    announcement = `Feature ${feature.name}${isSelected ? ', selected' : ''}. ${feature.description || ''}`;
                }
            } else if (type === 'plan') {
                const plan = plans.find(p => p.id === id);
                if (plan) {
                    announcement = `Plan ${plan.name}, tier ${plan.tier}`;
                }
            }

            if (announcement) {
                announceAction(announcement);
            }
        }
    }, [features, plans, selectedFeatures, announceAction]);

    // Navigate to next/previous item
    const navigateItems = useCallback((direction: 'next' | 'previous' | 'first' | 'last') => {
        const { focusedItemType, focusedIndex } = navigationState;

        if (focusedItemType === 'feature') {
            const maxIndex = features.length - 1;
            let newIndex = focusedIndex;

            switch (direction) {
                case 'next':
                    newIndex = Math.min(maxIndex, focusedIndex + 1);
                    break;
                case 'previous':
                    newIndex = Math.max(0, focusedIndex - 1);
                    break;
                case 'first':
                    newIndex = 0;
                    break;
                case 'last':
                    newIndex = maxIndex;
                    break;
            }

            if (newIndex !== focusedIndex && features[newIndex]) {
                setFocusedItem(features[newIndex]!.id, 'feature', newIndex);
            }
        } else if (focusedItemType === 'plan') {
            const maxIndex = plans.length - 1;
            let newIndex = focusedIndex;

            switch (direction) {
                case 'next':
                    newIndex = Math.min(maxIndex, focusedIndex + 1);
                    break;
                case 'previous':
                    newIndex = Math.max(0, focusedIndex - 1);
                    break;
                case 'first':
                    newIndex = 0;
                    break;
                case 'last':
                    newIndex = maxIndex;
                    break;
            }

            if (newIndex !== focusedIndex && plans[newIndex]) {
                setFocusedItem(plans[newIndex]!.id, 'plan', newIndex);
            }
        }
    }, [navigationState, features, plans, setFocusedItem]);

    // Handle keyboard events
    const handleKeyDown = useCallback((event: KeyboardEvent) => {
        if (!enabled) return;

        const { key, ctrlKey, shiftKey, altKey } = event;
        const { focusedItemId, focusedItemType } = navigationState;

        // Prevent default for navigation keys
        const navigationKeys = [
            KEYBOARD_SHORTCUTS.ARROW_UP,
            KEYBOARD_SHORTCUTS.ARROW_DOWN,
            KEYBOARD_SHORTCUTS.ARROW_LEFT,
            KEYBOARD_SHORTCUTS.ARROW_RIGHT,
            KEYBOARD_SHORTCUTS.HOME,
            KEYBOARD_SHORTCUTS.END,
            KEYBOARD_SHORTCUTS.PAGE_UP,
            KEYBOARD_SHORTCUTS.PAGE_DOWN,
            KEYBOARD_SHORTCUTS.SPACE,
            KEYBOARD_SHORTCUTS.ENTER,
        ];

        if (navigationKeys.includes(key as typeof navigationKeys[number])) {
            event.preventDefault();
        }

        // Handle navigation
        switch (key) {
            case KEYBOARD_SHORTCUTS.ARROW_UP:
                navigateItems('previous');
                break;

            case KEYBOARD_SHORTCUTS.ARROW_DOWN:
                navigateItems('next');
                break;

            case KEYBOARD_SHORTCUTS.ARROW_LEFT:
                // Switch to features if on plans
                if (focusedItemType === 'plan' && features.length > 0) {
                    setFocusedItem(features[0]!.id, 'feature', 0);
                }
                break;

            case KEYBOARD_SHORTCUTS.ARROW_RIGHT:
                // Switch to plans if on features
                if (focusedItemType === 'feature' && plans.length > 0) {
                    setFocusedItem(plans[0]!.id, 'plan', 0);
                }
                break;

            case KEYBOARD_SHORTCUTS.HOME:
                navigateItems('first');
                break;

            case KEYBOARD_SHORTCUTS.END:
                navigateItems('last');
                break;

            case KEYBOARD_SHORTCUTS.PAGE_UP:
                // Navigate up by 10 items
                for (let i = 0; i < 10; i++) {
                    navigateItems('previous');
                }
                break;

            case KEYBOARD_SHORTCUTS.PAGE_DOWN:
                // Navigate down by 10 items
                for (let i = 0; i < 10; i++) {
                    navigateItems('next');
                }
                break;
        }

        // Handle selection and actions
        switch (key) {
            case KEYBOARD_SHORTCUTS.SPACE:
                if (focusedItemId && focusedItemType === 'feature') {
                    onFeatureSelect(focusedItemId);
                    const feature = features.find(f => f.id === focusedItemId);
                    if (feature) {
                        const isSelected = selectedFeatures.includes(focusedItemId);
                        announceAction(`Feature ${feature.name} ${isSelected ? 'selected' : 'deselected'}`);
                    }
                }
                break;

            case KEYBOARD_SHORTCUTS.ENTER:
                if (focusedItemId && focusedItemType === 'feature' && shiftKey) {
                    // Assign to first available plan
                    if (plans.length > 0) {
                        onFeatureAssign(focusedItemId, plans[0]!.id);
                        const feature = features.find(f => f.id === focusedItemId);
                        if (feature) {
                            announceAction(`Feature ${feature.name} assigned to ${plans[0]!.name}`);
                        }
                    }
                } else if (focusedItemId && focusedItemType === 'feature') {
                    // Edit feature
                    const feature = features.find(f => f.id === focusedItemId);
                    if (feature && onFeatureEdit) {
                        onFeatureEdit(feature);
                        announceAction(`Editing feature ${feature.name}`);
                    }
                }
                break;

            case KEYBOARD_SHORTCUTS.ESCAPE:
                // Clear focus
                setFocusedItem(null, null, 0);
                announceAction('Navigation cleared');
                break;
        }

        // Handle bulk operations with Ctrl key
        if (ctrlKey) {
            switch (key.toLowerCase()) {
                case KEYBOARD_SHORTCUTS.SELECT_ALL:
                    if (onBulkSelectAll) {
                        onBulkSelectAll();
                        announceAction(`All ${features.length} features selected`);
                    }
                    break;

                case KEYBOARD_SHORTCUTS.DESELECT_ALL:
                    if (onBulkSelectNone) {
                        onBulkSelectNone();
                        announceAction('All features deselected');
                    }
                    break;
            }
        }

        // Handle edit with 'e' key
        if (key.toLowerCase() === KEYBOARD_SHORTCUTS.EDIT && focusedItemId && focusedItemType === 'feature') {
            const feature = features.find(f => f.id === focusedItemId);
            if (feature && onFeatureEdit) {
                onFeatureEdit(feature);
                announceAction(`Editing feature ${feature.name}`);
            }
        }

        // Handle delete with Delete key
        if (key === KEYBOARD_SHORTCUTS.DELETE && focusedItemId && focusedItemType === 'feature') {
            // Remove from first plan if assigned
            const feature = features.find(f => f.id === focusedItemId);
            if (feature && feature.platformPlanFeatures && feature.platformPlanFeatures.length > 0) {
                const firstAssignment = feature.platformPlanFeatures[0];
                if (firstAssignment) {
                    onFeatureRemove(focusedItemId, firstAssignment.planId);
                }
                announceAction(`Feature ${feature.name} removed from plan`);
            }
        }
    }, [
        enabled,
        navigationState,
        features,
        plans,
        selectedFeatures,
        navigateItems,
        setFocusedItem,
        onFeatureSelect,
        onFeatureAssign,
        onFeatureRemove,
        onFeatureEdit,
        onBulkSelectAll,
        onBulkSelectNone,
        announceAction,
    ]);

    // Get focus props for elements
    const getFocusProps = useCallback((
        id: string,
        type: 'feature' | 'plan' | 'action',
        index: number
    ) => {
        const isFocused = navigationState.focusedItemId === id && navigationState.focusedItemType === type;
        const isSelected = type === 'feature' && selectedFeatures.includes(id);

        return {
            tabIndex: isFocused ? 0 : -1,
            'aria-selected': type === 'feature' ? isSelected : undefined,
            'data-focused': isFocused,
            onFocus: () => setFocusedItem(id, type, index),
            onBlur: () => {
                // Only clear focus if not navigating with keyboard
                setTimeout(() => {
                    if (!navigationState.isNavigating) {
                        setFocusedItem(null, null, 0);
                    }
                }, 100);
            },
        };
    }, [navigationState, selectedFeatures, setFocusedItem]);

    // Set up global keyboard event listener
    useEffect(() => {
        if (enabled) {
            document.addEventListener('keydown', handleKeyDown);
            return () => document.removeEventListener('keydown', handleKeyDown);
        }
        return undefined;
    }, [enabled, handleKeyDown]);

    // Initialize focus on first feature if none focused
    useEffect(() => {
        if (enabled && !navigationState.focusedItemId && features.length > 0) {
            setFocusedItem(features[0]!.id, 'feature', 0);
        }
    }, [enabled, navigationState.focusedItemId, features, setFocusedItem]);

    return {
        focusedItemId: navigationState.focusedItemId,
        focusedItemType: navigationState.focusedItemType,
        focusedIndex: navigationState.focusedIndex,
        isNavigating: navigationState.isNavigating,
        handleKeyDown,
        setFocusedItem,
        getFocusProps,
        announceAction,
    };
}

// Hook for managing keyboard shortcuts help
export function useKeyboardShortcuts() {
    const [showHelp, setShowHelp] = useState(false);

    const shortcuts = [
        { key: '↑/↓', description: 'Navigate up/down' },
        { key: '←/→', description: 'Switch between features and plans' },
        { key: 'Space', description: 'Select/deselect feature' },
        { key: 'Enter', description: 'Edit feature' },
        { key: 'Shift+Enter', description: 'Assign to first plan' },
        { key: 'E', description: 'Edit feature' },
        { key: 'Delete', description: 'Remove from plan' },
        { key: 'Ctrl+A', description: 'Select all features' },
        { key: 'Ctrl+D', description: 'Deselect all features' },
        { key: 'Home/End', description: 'Go to first/last item' },
        { key: 'Page Up/Down', description: 'Navigate by 10 items' },
        { key: 'Escape', description: 'Clear navigation' },
    ];

    const toggleHelp = useCallback(() => {
        setShowHelp(prev => !prev);
    }, []);

    return {
        shortcuts,
        showHelp,
        toggleHelp,
        setShowHelp,
    };
}