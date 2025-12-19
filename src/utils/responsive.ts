// Responsive design utilities and breakpoints
export const breakpoints = {
    sm: 640,
    md: 768,
    lg: 1024,
    xl: 1280,
    '2xl': 1536,
} as const;

export type Breakpoint = keyof typeof breakpoints;

// Check if current viewport matches breakpoint
export const useBreakpoint = (breakpoint: Breakpoint): boolean => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth >= breakpoints[breakpoint];
};

// Get current breakpoint
export const getCurrentBreakpoint = (): Breakpoint => {
    if (typeof window === 'undefined') return 'sm';

    const width = window.innerWidth;

    if (width >= breakpoints['2xl']) return '2xl';
    if (width >= breakpoints.xl) return 'xl';
    if (width >= breakpoints.lg) return 'lg';
    if (width >= breakpoints.md) return 'md';
    return 'sm';
};

// Responsive spacing utilities
export const spacing = {
    section: {
        py: 'py-10 sm:py-16 lg:py-24',
        px: 'px-4 sm:px-6 lg:px-8',
        mb: 'mb-8 sm:mb-12 lg:mb-16',
    },
    container: {
        maxWidth: 'max-w-7xl mx-auto',
        padding: 'px-4 sm:px-6 lg:px-8',
    },
    grid: {
        cols1: 'grid-cols-1',
        cols2: 'grid-cols-1 sm:grid-cols-2',
        cols3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
        cols4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
        gap: 'gap-6 sm:gap-8',
    },
    text: {
        hero: 'text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl',
        heading: 'text-2xl sm:text-3xl md:text-4xl lg:text-5xl',
        subheading: 'text-xl sm:text-2xl md:text-3xl',
        body: 'text-base sm:text-lg',
        small: 'text-sm sm:text-base',
    },
} as const;

// Performance optimization utilities
export const optimizeForMobile = () => {
    if (typeof window === 'undefined') return false;

    // Detect mobile devices
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
    );

    // Reduce animations on mobile for better performance
    if (isMobile) {
        document.documentElement.style.setProperty('--animation-duration', '0.2s');
    }

    return isMobile;
};

// Intersection Observer options for different use cases
export const observerOptions = {
    lazy: {
        rootMargin: '50px',
        threshold: 0.1,
    },
    animation: {
        rootMargin: '-100px',
        threshold: 0.1,
    },
    critical: {
        rootMargin: '0px',
        threshold: 0.5,
    },
} as const;
