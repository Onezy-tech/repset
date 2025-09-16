'use client';

import Image from 'next/image';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';

interface LazyExerciseImageProps {
    src: string;
    alt: string;
    isVisible: boolean;
    priority?: boolean;
    className?: string;
}

/**
 * Lazy loading image component optimized for exercise images
 * - Stable src (no cache-buster).
 * - Only renders once it's ever been visible (or priority).
 * - Guards setState to avoid redundant renders.
 */
export const LazyExerciseImage = memo<LazyExerciseImageProps>(({
    src,
    alt,
    isVisible,
    priority = false,
    className = '',
}) => {
    const [isLoaded, setIsLoaded] = useState(false);
    const [hasError, setHasError] = useState(false);
    const [hasEverBeenVisible, setHasEverBeenVisible] = useState<boolean>(priority);

    // ✅ Stable, memoized source — NEVER append Date.now() or other changing params
    const stableSrc = useMemo(() => src || '', [src]);

    // Once visible, remember it to avoid mount/unmount churn
    useEffect(() => {
        if (isVisible && !hasEverBeenVisible) {
            setHasEverBeenVisible(true);
        }
    }, [isVisible, hasEverBeenVisible]);

    // Optimized image loading handlers (guard redundant updates)
    const handleLoad = useCallback(() => {
        setIsLoaded(prev => (prev ? prev : true));
    }, []);

    const handleError = useCallback(() => {
        setHasError(prev => (prev ? prev : true));
        setIsLoaded(false);
    }, []);

    // Don't render the image until it's ever been visible (unless priority)
    if (!hasEverBeenVisible) {
        return (
            <div className={`w-full h-full bg-gray-800/50 flex items-center justify-center ${className}`}>
                <div className="w-8 h-8 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    // Error state with fallback
    if (hasError || !stableSrc) {
        return (
            <div className={`w-full h-full bg-gray-800/50 flex flex-col items-center justify-center text-gray-400 ${className}`}>
                <i className="ri-image-line text-2xl mb-2" />
                <span className="text-xs">Image unavailable</span>
            </div>
        );
    }

    const isGif = stableSrc.toLowerCase().includes('.gif');

    return (
        <div className={`relative w-full h-full ${className}`}>
            {/* Loading placeholder */}
            {!isLoaded && (
                <div className="absolute inset-0 bg-gray-800/50 flex items-center justify-center">
                    <div className="w-8 h-8 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />
                </div>
            )}

            {/* Optimized Next.js Image with lazy loading */}
            <Image
                src={stableSrc}                // ✅ stable, no cache-buster
                alt={alt}
                fill
                className={`object-cover transition-all duration-500 ${isLoaded ? 'opacity-100 blur-0' : 'opacity-0 blur-sm'}`}
                onLoad={handleLoad}
                onError={handleError}
                priority={priority}
                unoptimized={isGif}            // Don't optimize GIFs
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                loading={priority ? 'eager' : 'lazy'}
            />
        </div>
    );
});

LazyExerciseImage.displayName = 'LazyExerciseImage';
