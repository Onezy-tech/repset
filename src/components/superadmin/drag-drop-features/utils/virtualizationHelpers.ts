import { FeatureDefinition } from '@/types/dragDrop';

// Performance monitoring utilities
export class VirtualizationPerformanceMonitor {
    private renderTimes: number[] = [];
    private maxSamples = 100;

    recordRenderTime(startTime: number, endTime: number) {
        const renderTime = endTime - startTime;
        this.renderTimes.push(renderTime);

        // Keep only the last N samples
        if (this.renderTimes.length > this.maxSamples) {
            this.renderTimes.shift();
        }
    }

    getAverageRenderTime(): number {
        if (this.renderTimes.length === 0) return 0;
        return this.renderTimes.reduce((sum, time) => sum + time, 0) / this.renderTimes.length;
    }

    getMaxRenderTime(): number {
        return this.renderTimes.length > 0 ? Math.max(...this.renderTimes) : 0;
    }

    getPerformanceMetrics() {
        return {
            averageRenderTime: this.getAverageRenderTime(),
            maxRenderTime: this.getMaxRenderTime(),
            sampleCount: this.renderTimes.length,
            isPerformant: this.getAverageRenderTime() < 16, // 60fps threshold
        };
    }

    reset() {
        this.renderTimes = [];
    }
}

// Virtualization optimization utilities
export const virtualizationUtils = {
    // Calculate optimal item height based on content
    calculateOptimalItemHeight(features: FeatureDefinition[], viewMode: 'grid' | 'list'): number {
        const baseHeight = viewMode === 'grid' ? 120 : 80;

        // Adjust based on average content length
        const avgNameLength = features.reduce((sum, f) => sum + f.name.length, 0) / features.length;
        const avgDescLength = features.reduce((sum, f) => sum + (f.description?.length || 0), 0) / features.length;

        let heightMultiplier = 1;

        // Increase height for longer content
        if (avgNameLength > 30) heightMultiplier += 0.1;
        if (avgDescLength > 100) heightMultiplier += 0.2;

        return Math.ceil(baseHeight * heightMultiplier);
    },

    // Calculate optimal overscan count based on scroll speed and item count
    calculateOptimalOverscan(itemCount: number, scrollSpeed: number = 1): number {
        const baseOverscan = 5;

        if (itemCount > 1000) {
            return Math.max(2, Math.floor(baseOverscan * 0.6));
        } else if (itemCount > 500) {
            return Math.max(3, Math.floor(baseOverscan * 0.8));
        }

        // Adjust for scroll speed
        return Math.min(10, Math.max(2, Math.floor(baseOverscan * scrollSpeed)));
    },

    // Optimize feature data for virtualization
    optimizeFeatureData(features: FeatureDefinition[]): FeatureDefinition[] {
        return features.map(feature => ({
            ...feature,
            // Pre-calculate display strings to avoid repeated calculations
            displayName: feature.name,
            displayDescription: feature.description?.substring(0, 150) + (feature.description && feature.description.length > 150 ? '...' : ''),
            searchableText: `${feature.name} ${feature.description || ''} ${feature.code} ${feature.category}`.toLowerCase(),
        }));
    },

    // Create virtual list items with proper indexing
    createVirtualListItems<T>(
        items: T[],
        groupBy?: (item: T) => string,
        sortBy?: (a: T, b: T) => number
    ): Array<{ type: 'item' | 'group'; data: T | string; index: number }> {
        let sortedItems = sortBy ? [...items].sort(sortBy) : items;
        const virtualItems: Array<{ type: 'item' | 'group'; data: T | string; index: number }> = [];
        let index = 0;

        if (groupBy) {
            const groups = sortedItems.reduce((acc, item) => {
                const group = groupBy(item);
                if (!acc[group]) acc[group] = [];
                acc[group]!.push(item);
                return acc;
            }, {} as Record<string, T[]>);

            Object.entries(groups).forEach(([groupName, groupItems]) => {
                // Add group header
                virtualItems.push({
                    type: 'group',
                    data: groupName,
                    index: index++,
                });

                // Add group items
                groupItems.forEach(item => {
                    virtualItems.push({
                        type: 'item',
                        data: item,
                        index: index++,
                    });
                });
            });
        } else {
            sortedItems.forEach(item => {
                virtualItems.push({
                    type: 'item',
                    data: item,
                    index: index++,
                });
            });
        }

        return virtualItems;
    },

    // Debounce function for search and filter operations
    debounce<T extends (...args: any[]) => any>(
        func: T,
        wait: number,
        immediate?: boolean
    ): (...args: Parameters<T>) => void {
        let timeout: NodeJS.Timeout | null = null;

        return function executedFunction(...args: Parameters<T>) {
            const later = () => {
                timeout = null;
                if (!immediate) func(...args);
            };

            const callNow = immediate && !timeout;

            if (timeout) clearTimeout(timeout);
            timeout = setTimeout(later, wait);

            if (callNow) func(...args);
        };
    },

    // Memory-efficient feature filtering
    createMemoizedFilter(
        searchTerm: string,
        filters: any,
        cacheSize: number = 100
    ) {
        const cache = new Map<string, FeatureDefinition[]>();
        const cacheKeys: string[] = [];

        return (features: FeatureDefinition[]): FeatureDefinition[] => {
            const cacheKey = JSON.stringify({ searchTerm, filters });

            // Check cache first
            if (cache.has(cacheKey)) {
                return cache.get(cacheKey)!;
            }

            // Apply filters
            const filtered = features.filter(feature => {
                // Search filter
                if (searchTerm) {
                    const searchLower = searchTerm.toLowerCase();
                    const searchableText = (feature as any).searchableText ||
                        `${feature.name} ${feature.description || ''} ${feature.code} ${feature.category}`.toLowerCase();

                    if (!searchableText.includes(searchLower)) return false;
                }

                // Other filters...
                return true;
            });

            // Cache the result
            cache.set(cacheKey, filtered);
            cacheKeys.push(cacheKey);

            // Maintain cache size
            if (cacheKeys.length > cacheSize) {
                const oldestKey = cacheKeys.shift()!;
                cache.delete(oldestKey);
            }

            return filtered;
        };
    },
};

// Virtual scrolling utilities
export const scrollUtils = {
    // Calculate visible range for virtual scrolling
    calculateVisibleRange(
        scrollTop: number,
        containerHeight: number,
        itemHeight: number,
        itemCount: number,
        overscan: number = 5
    ): { start: number; end: number; visibleStart: number; visibleEnd: number } {
        const visibleStart = Math.floor(scrollTop / itemHeight);
        const visibleEnd = Math.min(
            itemCount - 1,
            Math.ceil((scrollTop + containerHeight) / itemHeight)
        );

        const start = Math.max(0, visibleStart - overscan);
        const end = Math.min(itemCount - 1, visibleEnd + overscan);

        return { start, end, visibleStart, visibleEnd };
    },

    // Smooth scroll to item
    scrollToItem(
        listRef: React.RefObject<any>,
        index: number,
        align: 'start' | 'center' | 'end' = 'start',
        animated: boolean = true
    ) {
        if (!listRef.current) return;

        if (animated) {
            listRef.current.scrollToItem(index, align);
        } else {
            // Immediate scroll without animation
            listRef.current.scrollToItem(index, align);
        }
    },

    // Get scroll position for item
    getScrollPositionForItem(
        index: number,
        itemHeight: number,
        containerHeight: number,
        align: 'start' | 'center' | 'end' = 'start'
    ): number {
        const itemTop = index * itemHeight;

        switch (align) {
            case 'start':
                return itemTop;
            case 'center':
                return itemTop - (containerHeight - itemHeight) / 2;
            case 'end':
                return itemTop - containerHeight + itemHeight;
            default:
                return itemTop;
        }
    },
};

// Drag and drop optimization for virtual lists
export const virtualDragDropUtils = {
    // Get drop index from mouse position in virtual list
    getDropIndexFromPosition(
        mouseY: number,
        scrollTop: number,
        itemHeight: number,
        containerTop: number
    ): number {
        const relativeY = mouseY - containerTop + scrollTop;
        return Math.floor(relativeY / itemHeight);
    },

    // Handle drag over virtual list
    handleVirtualDragOver(
        event: DragEvent,
        listRef: React.RefObject<any>,
        itemHeight: number,
        onDragOver?: (index: number) => void
    ) {
        if (!listRef.current) return;

        const rect = listRef.current.getBoundingClientRect();
        const scrollTop = listRef.current.scrollTop || 0;
        const dropIndex = this.getDropIndexFromPosition(
            event.clientY,
            scrollTop,
            itemHeight,
            rect.top
        );

        onDragOver?.(dropIndex);

        // Auto-scroll when dragging near edges
        const scrollThreshold = 50;
        const scrollSpeed = 10;

        if (event.clientY - rect.top < scrollThreshold) {
            // Scroll up
            listRef.current.scrollTop = Math.max(0, scrollTop - scrollSpeed);
        } else if (rect.bottom - event.clientY < scrollThreshold) {
            // Scroll down
            listRef.current.scrollTop = scrollTop + scrollSpeed;
        }
    },

    // Optimize drag preview for virtual items
    createVirtualDragPreview(
        draggedItems: any[],
        maxPreviewItems: number = 3
    ): HTMLElement {
        const preview = document.createElement('div');
        preview.className = 'virtual-drag-preview';
        preview.style.cssText = `
            position: absolute;
            top: -1000px;
            left: -1000px;
            background: rgba(0, 0, 0, 0.8);
            border-radius: 8px;
            padding: 8px;
            color: white;
            font-size: 12px;
            z-index: 1000;
            pointer-events: none;
        `;

        const itemsToShow = draggedItems.slice(0, maxPreviewItems);
        const remainingCount = draggedItems.length - itemsToShow.length;

        itemsToShow.forEach(item => {
            const itemDiv = document.createElement('div');
            itemDiv.textContent = item.name || item.toString();
            itemDiv.style.marginBottom = '4px';
            preview.appendChild(itemDiv);
        });

        if (remainingCount > 0) {
            const moreDiv = document.createElement('div');
            moreDiv.textContent = `+${remainingCount} more`;
            moreDiv.style.fontStyle = 'italic';
            preview.appendChild(moreDiv);
        }

        document.body.appendChild(preview);
        return preview;
    },
};