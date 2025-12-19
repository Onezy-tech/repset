"use client";

import { useEffect, useRef } from 'react';

interface PerformanceMetrics {
    componentName: string;
    renderTime: number;
    mountTime: number;
}

export const usePerformanceMonitor = (componentName: string) => {
    const mountTimeRef = useRef<number>(0);
    const renderStartRef = useRef<number>(0);

    useEffect(() => {
        // Record mount time
        mountTimeRef.current = performance.now();

        return () => {
            // Log unmount time if needed
            const unmountTime = performance.now();
            console.log(`${componentName} was mounted for ${unmountTime - mountTimeRef.current}ms`);
        };
    }, [componentName]);

    const startRenderMeasurement = () => {
        renderStartRef.current = performance.now();
    };

    const endRenderMeasurement = () => {
        if (renderStartRef.current > 0) {
            const renderTime = performance.now() - renderStartRef.current;
            console.log(`${componentName} render time: ${renderTime.toFixed(2)}ms`);
            renderStartRef.current = 0;
            return renderTime;
        }
        return 0;
    };

    const measureAsync = async <T>(operation: () => Promise<T>, operationName: string): Promise<T> => {
        const start = performance.now();
        try {
            const result = await operation();
            const end = performance.now();
            console.log(`${componentName} - ${operationName}: ${(end - start).toFixed(2)}ms`);
            return result;
        } catch (error) {
            const end = performance.now();
            console.error(`${componentName} - ${operationName} failed after ${(end - start).toFixed(2)}ms:`, error);
            throw error;
        }
    };

    return {
        startRenderMeasurement,
        endRenderMeasurement,
        measureAsync,
    };
};

// Hook for monitoring intersection observer performance
export const useIntersectionPerformance = (componentName: string) => {
    const observerRef = useRef<IntersectionObserver | null>(null);
    const entriesCountRef = useRef<number>(0);

    useEffect(() => {
        return () => {
            if (observerRef.current) {
                console.log(`${componentName} IntersectionObserver processed ${entriesCountRef.current} entries`);
                observerRef.current.disconnect();
            }
        };
    }, [componentName]);

    const createOptimizedObserver = (
        callback: IntersectionObserverCallback,
        options?: IntersectionObserverInit
    ) => {
        const optimizedCallback: IntersectionObserverCallback = (entries, observer) => {
            entriesCountRef.current += entries.length;
            callback(entries, observer);
        };

        observerRef.current = new IntersectionObserver(optimizedCallback, {
            rootMargin: '50px',
            threshold: 0.1,
            ...options,
        });

        return observerRef.current;
    };

    return { createOptimizedObserver };
};

// Hook for monitoring scroll performance
export const useScrollPerformance = (componentName: string) => {
    const scrollCountRef = useRef<number>(0);
    const lastScrollTimeRef = useRef<number>(0);

    useEffect(() => {
        const handleScroll = () => {
            scrollCountRef.current++;
            lastScrollTimeRef.current = performance.now();
        };

        const throttledScroll = throttle(handleScroll, 16); // ~60fps
        window.addEventListener('scroll', throttledScroll, { passive: true });

        return () => {
            window.removeEventListener('scroll', throttledScroll);
            console.log(`${componentName} processed ${scrollCountRef.current} scroll events`);
        };
    }, [componentName]);

    return {
        getScrollCount: () => scrollCountRef.current,
        getLastScrollTime: () => lastScrollTimeRef.current,
    };
};

// Throttle utility
function throttle<T extends (...args: any[]) => any>(func: T, limit: number): T {
    let inThrottle: boolean;
    return ((...args: Parameters<T>) => {
        if (!inThrottle) {
            func(...args);
            inThrottle = true;
            setTimeout(() => (inThrottle = false), limit);
        }
    }) as T;
}
