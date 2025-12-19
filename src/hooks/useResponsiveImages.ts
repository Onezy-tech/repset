"use client";

import { useCallback, useEffect, useState } from 'react';

interface ResponsiveImageConfig {
    src: string;
    srcSet?: string;
    sizes?: string;
    alt: string;
    priority?: boolean;
    quality?: number;
}

interface ImageState {
    isLoaded: boolean;
    isLoading: boolean;
    hasError: boolean;
    currentSrc: string;
}

export const useResponsiveImages = (config: ResponsiveImageConfig) => {
    const [imageState, setImageState] = useState<ImageState>({
        isLoaded: false,
        isLoading: false,
        hasError: false,
        currentSrc: config.src,
    });

    const [isInView, setIsInView] = useState(config.priority || false);

    // Intersection Observer for lazy loading
    const observerCallback = useCallback((entries: IntersectionObserverEntry[]) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                setIsInView(true);
            }
        });
    }, []);

    const setupIntersectionObserver = useCallback((element: HTMLElement | null) => {
        if (!element || config.priority) return;

        const observer = new IntersectionObserver(observerCallback, {
            rootMargin: '50px',
            threshold: 0.1,
        });

        observer.observe(element);

        return () => observer.disconnect();
    }, [observerCallback, config.priority]);

    // Load image when in view
    useEffect(() => {
        if (!isInView || imageState.isLoaded || imageState.isLoading) return;

        setImageState(prev => ({ ...prev, isLoading: true }));

        const img = new Image();

        img.onload = () => {
            setImageState(prev => ({
                ...prev,
                isLoaded: true,
                isLoading: false,
                hasError: false,
            }));
        };

        img.onerror = () => {
            setImageState(prev => ({
                ...prev,
                isLoaded: false,
                isLoading: false,
                hasError: true,
            }));
        };

        // Set srcset if available
        if (config.srcSet) {
            img.srcset = config.srcSet;
        }

        img.src = config.src;
    }, [isInView, config.src, config.srcSet, imageState.isLoaded, imageState.isLoading]);

    // Generate responsive image props
    const getImageProps = useCallback(() => {
        const baseProps = {
            alt: config.alt,
            loading: config.priority ? 'eager' as const : 'lazy' as const,
            decoding: 'async' as const,
        };

        if (isInView) {
            return {
                ...baseProps,
                src: config.src,
                srcSet: config.srcSet,
                sizes: config.sizes,
            };
        }

        // Return placeholder props when not in view
        return {
            ...baseProps,
            src: generatePlaceholder(),
        };
    }, [isInView, config]);

    return {
        ...imageState,
        isInView,
        setupIntersectionObserver,
        getImageProps,
    };
};

// Generate a lightweight placeholder image
const generatePlaceholder = (width = 400, height = 300) => {
    return `data:image/svg+xml;base64,${btoa(`
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#1f2937"/>
      <text x="50%" y="50%" font-family="Arial" font-size="14" fill="#6b7280" text-anchor="middle" dy=".3em">
        Loading...
      </text>
    </svg>
  `)}`;
};

// Hook for managing multiple images
export const useImagePreloader = (imageSources: string[]) => {
    const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());
    const [failedImages, setFailedImages] = useState<Set<string>>(new Set());

    const preloadImages = useCallback(async () => {
        const promises = imageSources.map((src) => {
            return new Promise<string>((resolve, reject) => {
                const img = new Image();
                img.onload = () => resolve(src);
                img.onerror = () => reject(src);
                img.src = src;
            });
        });

        const results = await Promise.allSettled(promises);

        const loaded = new Set<string>();
        const failed = new Set<string>();

        results.forEach((result, index) => {
            const src = imageSources[index];
            if (src) {
                if (result.status === 'fulfilled') {
                    loaded.add(src);
                } else {
                    failed.add(src);
                }
            }
        });

        setLoadedImages(loaded);
        setFailedImages(failed);
    }, [imageSources]);

    useEffect(() => {
        preloadImages();
    }, [preloadImages]);

    return {
        loadedImages,
        failedImages,
        isImageLoaded: (src: string) => loadedImages.has(src),
        isImageFailed: (src: string) => failedImages.has(src),
        preloadImages,
    };
};

// Hook for responsive breakpoint detection
export const useResponsiveBreakpoint = () => {
    const [breakpoint, setBreakpoint] = useState<string>('sm');

    useEffect(() => {
        const updateBreakpoint = () => {
            const width = window.innerWidth;
            if (width >= 1536) setBreakpoint('2xl');
            else if (width >= 1280) setBreakpoint('xl');
            else if (width >= 1024) setBreakpoint('lg');
            else if (width >= 768) setBreakpoint('md');
            else if (width >= 640) setBreakpoint('sm');
            else setBreakpoint('xs');
        };

        updateBreakpoint();

        const debouncedUpdate = debounce(updateBreakpoint, 150);
        window.addEventListener('resize', debouncedUpdate);

        return () => window.removeEventListener('resize', debouncedUpdate);
    }, []);

    return breakpoint;
};

// Debounce utility
function debounce<T extends (...args: any[]) => any>(func: T, wait: number): T {
    let timeout: NodeJS.Timeout;
    return ((...args: Parameters<T>) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => func(...args), wait);
    }) as T;
}
