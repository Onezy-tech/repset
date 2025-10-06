"use client";

import { useEffect, useState } from "react";

export default function ScrollProgress() {
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const findScrollableElement = () => {
      // Check if document itself is scrollable
      const docElement = document.documentElement;
      const body = document.body;
      
      if (docElement.scrollHeight > docElement.clientHeight) {
        return docElement;
      }
      if (body.scrollHeight > body.clientHeight) {
        return body;
      }
      
      // Find other scrollable containers
      const scrollableElements = document.querySelectorAll('*');
      for (const element of scrollableElements) {
        const computedStyle = getComputedStyle(element);
        const isScrollable = (computedStyle.overflowY === 'scroll' || computedStyle.overflowY === 'auto') &&
                            element.scrollHeight > element.clientHeight;
        if (isScrollable) {
          return element as HTMLElement;
        }
      }
      
      return window; // fallback to window
    };

    const calculateProgress = () => {
      const scrollableElement = findScrollableElement();
      
      let scrollTop, scrollHeight, clientHeight;
      
      if (scrollableElement === window) {
        scrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
        scrollHeight = document.documentElement.scrollHeight || document.body.scrollHeight;
        clientHeight = window.innerHeight || document.documentElement.clientHeight;
      } else {
        const element = scrollableElement as HTMLElement;
        scrollTop = element.scrollTop;
        scrollHeight = element.scrollHeight;
        clientHeight = element.clientHeight;
      }
      
      const totalHeight = scrollHeight - clientHeight;
      
      if (totalHeight > 0) {
        const progress = (scrollTop / totalHeight) * 100;
        const clampedProgress = Math.max(0, Math.min(progress, 100));
        setScrollProgress(clampedProgress);
      } else {
        setScrollProgress(0);
      }
    };

    let ticking = false;
    const scrollHandler = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          calculateProgress();
          ticking = false;
        });
        ticking = true;
      }
    };

    // Calculate initial progress
    setTimeout(calculateProgress, 100); // Small delay to ensure DOM is ready
    
    // Add event listeners to multiple targets
    window.addEventListener('scroll', scrollHandler, { passive: true });
    document.addEventListener('scroll', scrollHandler, { passive: true });
    document.documentElement.addEventListener('scroll', scrollHandler, { passive: true });
    document.body.addEventListener('scroll', scrollHandler, { passive: true });
    window.addEventListener('resize', scrollHandler);
    
    // Also add scroll listeners to potential container elements
    const potentialContainers = document.querySelectorAll('[data-scroll-container], .scroll-container, main, #__next');
    potentialContainers.forEach(container => {
      container.addEventListener('scroll', scrollHandler, { passive: true });
    });
    
    // Force a recalculation after a short delay
    const timeoutId = setTimeout(() => {
      calculateProgress();
    }, 1000);

    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener('scroll', scrollHandler);
      document.removeEventListener('scroll', scrollHandler);
      document.documentElement.removeEventListener('scroll', scrollHandler);
      document.body.removeEventListener('scroll', scrollHandler);
      window.removeEventListener('resize', scrollHandler);
      potentialContainers.forEach(container => {
        container.removeEventListener('scroll', scrollHandler);
      });
    };
  }, []);

  return (
    <div className="fixed top-0 left-0 right-0 h-1 bg-gray-200/20 z-50 pointer-events-none">
      <div
        className="h-full bg-gradient-to-r from-red-500 to-orange-500 transition-all duration-200 ease-out"
        style={{ 
          width: `${scrollProgress}%`,
          transform: 'translateZ(0)' // Hardware acceleration
        }}
      />
    </div>
  );
}
