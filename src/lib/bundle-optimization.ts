/**
 * Bundle Optimization Utilities
 * 
 * Provides utilities for optimizing bundle size and loading performance
 * for the registration components.
 */

import { ComponentType, lazy } from 'react';

/**
 * Dynamic import with retry logic for better reliability
 */
export function createLazyComponent<T extends ComponentType<any>>(
  importFn: () => Promise<{ default: T }>,
  retries = 3
): ComponentType<any> {
  return lazy(async () => {
    let lastError: Error | null = null;
    
    for (let i = 0; i < retries; i++) {
      try {
        return await importFn();
      } catch (error) {
        lastError = error as Error;
        
        // Wait before retry (exponential backoff)
        if (i < retries - 1) {
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 1000));
        }
      }
    }
    
    throw lastError;
  });
}

/**
 * Preload a component for better UX
 */
export function preloadComponent(importFn: () => Promise<any>): void {
  // Only preload in browser environment
  if (typeof window === 'undefined') return;
  
  // Use requestIdleCallback if available, otherwise setTimeout
  const schedulePreload = (callback: () => void) => {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(callback, { timeout: 2000 });
    } else {
      setTimeout(callback, 100);
    }
  };
  
  schedulePreload(() => {
    importFn().catch(() => {
      // Silently fail preloading
    });
  });
}

/**
 * Resource hints for better loading performance
 */
export function addResourceHints() {
  if (typeof document === 'undefined') return;
  
  const hints = [
    // Preconnect to Google Maps API
    {
      rel: 'preconnect',
      href: 'https://maps.googleapis.com'
    },
    {
      rel: 'preconnect',
      href: 'https://maps.gstatic.com'
    },
    // DNS prefetch for other resources
    {
      rel: 'dns-prefetch',
      href: 'https://fonts.googleapis.com'
    }
  ];
  
  hints.forEach(hint => {
    const existing = document.querySelector(`link[rel="${hint.rel}"][href="${hint.href}"]`);
    if (!existing) {
      const link = document.createElement('link');
      link.rel = hint.rel;
      link.href = hint.href;
      document.head.appendChild(link);
    }
  });
}

/**
 * Optimize images for better loading
 */
export function optimizeImageLoading() {
  if (typeof document === 'undefined') return;
  
  // Add loading="lazy" to images that don't have it
  const images = document.querySelectorAll('img:not([loading])');
  images.forEach(img => {
    img.setAttribute('loading', 'lazy');
  });
  
  // Add decoding="async" for better performance
  const allImages = document.querySelectorAll('img:not([decoding])');
  allImages.forEach(img => {
    img.setAttribute('decoding', 'async');
  });
}

/**
 * Bundle size analyzer (development only)
 */
export function analyzeBundleSize() {
  if (process.env.NODE_ENV !== 'development') return;
  
  const getComponentSize = (componentName: string) => {
    // This is a rough estimation - in production you'd use webpack-bundle-analyzer
    const element = document.querySelector(`[data-component="${componentName}"]`);
    if (element) {
      return {
        name: componentName,
        domNodes: element.querySelectorAll('*').length,
        estimatedSize: element.innerHTML.length
      };
    }
    return null;
  };
  
  const components = [
    'StreamlinedGymRegistrationForm',
    'MapPickerHybrid',
    'RegistrationFormSubmission'
  ];
  
  const analysis = components
    .map(getComponentSize)
    .filter(Boolean);
  
  console.group('Bundle Size Analysis');
  analysis.forEach(component => {
    console.log(`${component?.name}: ~${component?.estimatedSize} bytes, ${component?.domNodes} nodes`);
  });
  console.groupEnd();
}

/**
 * Performance monitoring for registration flow
 */
export class RegistrationPerformanceMonitor {
  private metrics: Map<string, number> = new Map();
  private startTimes: Map<string, number> = new Map();
  
  start(metric: string): void {
    this.startTimes.set(metric, performance.now());
  }
  
  end(metric: string): number {
    const startTime = this.startTimes.get(metric);
    if (!startTime) return 0;
    
    const duration = performance.now() - startTime;
    this.metrics.set(metric, duration);
    this.startTimes.delete(metric);
    
    return duration;
  }
  
  getMetric(metric: string): number | undefined {
    return this.metrics.get(metric);
  }
  
  getAllMetrics(): Record<string, number> {
    return Object.fromEntries(this.metrics);
  }
  
  report(): void {
    if (process.env.NODE_ENV !== 'development') return;
    
    console.group('Registration Performance Metrics');
    for (const [metric, duration] of this.metrics) {
      console.log(`${metric}: ${duration.toFixed(2)}ms`);
    }
    console.groupEnd();
  }
  
  clear(): void {
    this.metrics.clear();
    this.startTimes.clear();
  }
}

// Global performance monitor instance
export const registrationPerformanceMonitor = new RegistrationPerformanceMonitor();

/**
 * Code splitting utilities for registration components
 */
export const LazyComponents = {
  // Map components
  MapPicker: createLazyComponent(() => import('../components/register/MapPickerHybrid')),
  GoogleMapWrapper: createLazyComponent(() => import('../components/register/GoogleMapWrapper')),
  
  // Form components
  FormSubmissionProgress: createLazyComponent(() => import('../components/register/FormSubmissionProgress')),
  
  // Preload functions
  preloadMapComponents: () => {
    preloadComponent(() => import('../components/register/MapPickerHybrid'));
    preloadComponent(() => import('../components/register/GoogleMapWrapper'));
  },
  
  preloadFormComponents: () => {
    preloadComponent(() => import('../components/register/FormSubmissionProgress'));
  }
};

/**
 * Initialize performance optimizations
 */
export function initializePerformanceOptimizations() {
  // Add resource hints
  addResourceHints();
  
  // Optimize images
  optimizeImageLoading();
  
  // Start performance monitoring
  registrationPerformanceMonitor.start('page-load');
  
  // Preload critical components after initial load
  if (typeof window !== 'undefined') {
    window.addEventListener('load', () => {
      registrationPerformanceMonitor.end('page-load');
      
      // Preload components that might be needed
      setTimeout(() => {
        LazyComponents.preloadMapComponents();
      }, 1000);
    });
  }
}