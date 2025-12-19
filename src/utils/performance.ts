// Performance monitoring and optimization utilities

export const measurePerformance = (name: string, fn: () => void) => {
    if (typeof window === 'undefined') return fn();

    const start = performance.now();
    fn();
    const end = performance.now();

    console.log(`${name} took ${end - start} milliseconds`);
};

export const debounce = <T extends (...args: any[]) => any>(
    func: T,
    wait: number
): ((...args: Parameters<T>) => void) => {
    let timeout: NodeJS.Timeout;

    return (...args: Parameters<T>) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => func(...args), wait);
    };
};

export const throttle = <T extends (...args: any[]) => any>(
    func: T,
    limit: number
): ((...args: Parameters<T>) => void) => {
    let inThrottle: boolean;

    return (...args: Parameters<T>) => {
        if (!inThrottle) {
            func(...args);
            inThrottle = true;
            setTimeout(() => (inThrottle = false), limit);
        }
    };
};

// Preload critical resources
export const preloadResource = (href: string, as: string = 'image') => {
    if (typeof document === 'undefined') return;

    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = as;
    link.href = href;
    document.head.appendChild(link);
};

// Lazy load non-critical resources
export const lazyLoadResource = (src: string, callback?: () => void) => {
    if (typeof window === 'undefined') return;

    const img = new Image();
    img.onload = () => callback?.();
    img.src = src;
};

// Check if user prefers reduced motion
export const prefersReducedMotion = (): boolean => {
    if (typeof window === 'undefined') return false;

    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

// Optimize animations based on device capabilities
export const getOptimizedAnimationConfig = () => {
    const isLowEnd = typeof navigator !== 'undefined' &&
        'connection' in navigator &&
        (navigator as any).connection?.effectiveType === 'slow-2g';

    const reducedMotion = prefersReducedMotion();

    return {
        duration: reducedMotion ? 0 : isLowEnd ? 0.2 : 0.6,
        ease: reducedMotion ? 'linear' : 'easeOut',
        stagger: reducedMotion ? 0 : isLowEnd ? 0.05 : 0.1,
    };
};

// Memory usage monitoring
export const monitorMemoryUsage = () => {
    if (typeof window === 'undefined' || !('memory' in performance)) return;

    const memory = (performance as any).memory;
    console.log({
        usedJSHeapSize: `${(memory.usedJSHeapSize / 1048576).toFixed(2)} MB`,
        totalJSHeapSize: `${(memory.totalJSHeapSize / 1048576).toFixed(2)} MB`,
        jsHeapSizeLimit: `${(memory.jsHeapSizeLimit / 1048576).toFixed(2)} MB`,
    });
};

// Cleanup unused resources
export const cleanupResources = () => {
    // Remove unused event listeners
    // Clear timeouts and intervals
    // Dispose of heavy objects
    if (typeof window !== 'undefined') {
        // Force garbage collection if available (dev mode)
        if ('gc' in window) {
            (window as any).gc();
        }
    }
};
