"use client"

import { FeatureDefinition } from '@/types/dragDrop';
import { useCallback, useEffect, useMemo, useState } from 'react';

interface VirtualizationSettings {
    enabled: boolean;
    threshold: number;
    itemHeight: number;
    overscanCount: number;
    bufferSize: number;
}

interface UseVirtualizationProps {
    features: FeatureDefinition[];
    viewMode: 'grid' | 'list';
    settings?: Partial<VirtualizationSettings>;
}

interface UseVirtualizationReturn {
    shouldVirtualize: boolean;
    itemHeight: number;
    overscanCount: number;
    settings: VirtualizationSettings;
    updateSettings: (newSettings: Partial<VirtualizationSettings>) => void;
    performance: {
        renderTime: number;
        itemCount: number;
        visibleItems: number;
    };
}

const DEFAULT_SETTINGS: VirtualizationSettings = {
    enabled: true,
    threshold: 50, // Enable virtualization when more than 50 items
    itemHeight: 120, // Default height for feature cards
    overscanCount: 5, // Number of items to render outside visible area
    bufferSize: 10, // Additional buffer for smooth scrolling
};

export function useVirtualization({
    features,
    viewMode,
    settings: userSettings = {},
}: UseVirtualizationProps): UseVirtualizationReturn {
    const [settings, setSettings] = useState<VirtualizationSettings>({
        ...DEFAULT_SETTINGS,
        ...userSettings,
    });

    const [performanceMetrics, setPerformanceMetrics] = useState({
        renderTime: 0,
        itemCount: 0,
        visibleItems: 0,
    });

    // Calculate if virtualization should be enabled
    const shouldVirtualize = useMemo(() => {
        return settings.enabled && features.length > settings.threshold;
    }, [settings.enabled, settings.threshold, features.length]);

    // Calculate item height based on view mode
    const itemHeight = useMemo(() => {
        const baseHeight = settings.itemHeight;

        // Adjust height based on view mode
        if (viewMode === 'grid') {
            return baseHeight; // Grid items are typically taller
        } else {
            return Math.floor(baseHeight * 0.7); // List items are more compact
        }
    }, [settings.itemHeight, viewMode]);

    // Calculate overscan count based on performance
    const overscanCount = useMemo(() => {
        // Adjust overscan based on item count for better performance
        if (features.length > 1000) {
            return Math.max(3, Math.floor(settings.overscanCount * 0.6));
        } else if (features.length > 500) {
            return Math.max(4, Math.floor(settings.overscanCount * 0.8));
        }
        return settings.overscanCount;
    }, [settings.overscanCount, features.length]);

    // Update settings
    const updateSettings = useCallback((newSettings: Partial<VirtualizationSettings>) => {
        setSettings(prev => ({
            ...prev,
            ...newSettings,
        }));
    }, []);

    // Performance monitoring
    useEffect(() => {
        const startTime = performance.now();

        // Simulate render time calculation
        const renderTime = performance.now() - startTime;

        setPerformanceMetrics(prev => ({
            ...prev,
            renderTime,
            itemCount: features.length,
            visibleItems: shouldVirtualize ? Math.min(features.length, overscanCount * 2) : features.length,
        }));
    }, [features.length, shouldVirtualize, overscanCount]);

    // Auto-adjust settings based on performance
    useEffect(() => {
        if (performanceMetrics.renderTime > 100 && features.length > 100) {
            // If rendering is slow, reduce overscan
            updateSettings({
                overscanCount: Math.max(2, Math.floor(settings.overscanCount * 0.8)),
            });
        }
    }, [performanceMetrics.renderTime, features.length, settings.overscanCount, updateSettings]);

    return {
        shouldVirtualize,
        itemHeight,
        overscanCount,
        settings,
        updateSettings,
        performance: performanceMetrics,
    };
}

// Hook for managing virtual list scroll position
export function useVirtualScrollPosition() {
    const [scrollTop, setScrollTop] = useState(0);
    const [scrollDirection, setScrollDirection] = useState<'up' | 'down'>('down');

    const handleScroll = useCallback((scrollTop: number) => {
        setScrollDirection(prev => {
            const direction = scrollTop > (prev === 'up' ? scrollTop : 0) ? 'down' : 'up';
            return direction;
        });
        setScrollTop(scrollTop);
    }, []);

    const scrollToTop = useCallback((listRef: React.RefObject<any>) => {
        if (listRef.current) {
            listRef.current.scrollToItem(0, 'start');
        }
    }, []);

    const scrollToItem = useCallback((listRef: React.RefObject<any>, index: number, align: 'start' | 'center' | 'end' = 'start') => {
        if (listRef.current) {
            listRef.current.scrollToItem(index, align);
        }
    }, []);

    return {
        scrollTop,
        scrollDirection,
        handleScroll,
        scrollToTop,
        scrollToItem,
    };
}

// Hook for optimizing drag and drop with virtualization
export function useVirtualizedDragDrop() {
    const [isDragging, setIsDragging] = useState(false);
    const [draggedItemIndex, setDraggedItemIndex] = useState<number | null>(null);

    const handleDragStart = useCallback((index: number) => {
        setIsDragging(true);
        setDraggedItemIndex(index);
    }, []);

    const handleDragEnd = useCallback(() => {
        setIsDragging(false);
        setDraggedItemIndex(null);
    }, []);

    // Optimize rendering during drag operations
    const getDragOptimizedProps = useCallback((index: number) => {
        const isBeingDragged = draggedItemIndex === index;
        const shouldOptimize = isDragging && !isBeingDragged;

        return {
            style: {
                // Reduce opacity for non-dragged items during drag
                opacity: shouldOptimize ? 0.7 : 1,
                // Disable pointer events for better performance
                pointerEvents: shouldOptimize ? 'none' as const : 'auto' as const,
            },
            'data-dragging': isDragging,
            'data-drag-target': isBeingDragged,
        };
    }, [isDragging, draggedItemIndex]);

    return {
        isDragging,
        draggedItemIndex,
        handleDragStart,
        handleDragEnd,
        getDragOptimizedProps,
    };
}