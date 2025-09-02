"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface MemberLayoutProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Responsive MemberLayout wrapper component for the member dashboard
 * Provides responsive grid system and proper spacing that scales across devices
 * Integrates with existing AutoSidebar and AutoHeader through the parent layout
 */
export function MemberLayout({ children, className }: MemberLayoutProps) {
  return (
    <div
      className={cn(
        // Base container with responsive padding
        "w-full min-h-full",
        // Mobile-first responsive padding
        "px-4 py-4",
        // Tablet responsive padding
        "sm:px-6 sm:py-6",
        // Desktop responsive padding
        "lg:px-8 lg:py-8",
        // Large desktop responsive padding
        "xl:px-10 xl:py-10",
        className
      )}
    >
      {/* Responsive dashboard grid container */}
      <div
        className={cn(
          // CSS Grid layout for responsive dashboard
          "grid gap-4",
          // Mobile: Single column
          "grid-cols-1",
          // Tablet: Maintain single column for better readability
          "sm:gap-6",
          // Desktop: Two-column layout (8/4 split)
          "xl:grid-cols-12 xl:gap-8",
          // Maximum width constraint for very large screens
          "max-w-[1600px] mx-auto"
        )}
      >
        {/* Primary content column */}
        <div
          className={cn(
            // Mobile and tablet: Full width
            "w-full",
            // Desktop: 8 columns (2/3 of the layout)
            "xl:col-span-8",
            // Responsive spacing between sections
            "space-y-4 sm:space-y-6 xl:space-y-8"
          )}
        >
          {/* Primary content will be rendered here */}
          <div className="primary-content">{children}</div>
        </div>

        {/* Secondary content column - hidden on mobile/tablet, visible on desktop */}
        <div
          className={cn(
            // Hidden on mobile and tablet
            "hidden xl:block",
            // Desktop: 4 columns (1/3 of the layout)
            "xl:col-span-4",
            // Responsive spacing between sections
            "space-y-6 xl:space-y-8"
          )}
        >
          {/* Secondary content placeholder - will be populated by specific dashboard components */}
          <div className="secondary-content">
            {/* This will be populated by QuickActions, SupportSection, MemberStats, etc. */}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Responsive content section wrapper for dashboard components
 * Provides consistent spacing and responsive behavior for individual sections
 * Updated for dark theme with glassmorphism styling
 */
export function MemberSection({
  children,
  className,
  title,
  description,
}: {
  children: React.ReactNode;
  className?: string;
  title?: string;
  description?: string;
}) {
  return (
    <section
      className={cn(
        // Glassmorphism styling for dark theme
        "bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800",
        // Mobile padding
        "p-4",
        // Tablet padding
        "sm:p-6",
        // Desktop padding
        "lg:p-8",
        // Smooth transitions for responsive changes
        "transition-all duration-200 ease-in-out",
        className
      )}
    >
      {/* Optional section header */}
      {(title || description) && (
        <div className="mb-4 sm:mb-6">
          {title && (
            <h2
              className={cn(
                "font-semibold text-white",
                // Responsive text sizing
                "text-lg sm:text-xl lg:text-2xl"
              )}
            >
              {title}
            </h2>
          )}
          {description && (
            <p
              className={cn(
                "text-gray-300 mt-1",
                // Responsive text sizing
                "text-sm sm:text-base"
              )}
            >
              {description}
            </p>
          )}
        </div>
      )}

      {/* Section content */}
      {children}
    </section>
  );
}

/**
 * Responsive grid wrapper for dashboard cards
 * Provides consistent responsive behavior for card-based layouts
 */
export function MemberGrid({
  children,
  className,
  columns = {
    mobile: 1,
    tablet: 2,
    desktop: 3,
  },
}: {
  children: React.ReactNode;
  className?: string;
  columns?: {
    mobile?: number;
    tablet?: number;
    desktop?: number;
  };
}) {
  const gridClasses = cn(
    "grid gap-4 sm:gap-6",
    // Mobile columns
    columns.mobile === 1 && "grid-cols-1",
    columns.mobile === 2 && "grid-cols-2",
    columns.mobile === 3 && "grid-cols-3",
    // Tablet columns
    columns.tablet === 1 && "sm:grid-cols-1",
    columns.tablet === 2 && "sm:grid-cols-2",
    columns.tablet === 3 && "sm:grid-cols-3",
    // Desktop columns
    columns.desktop === 1 && "lg:grid-cols-1",
    columns.desktop === 2 && "lg:grid-cols-2",
    columns.desktop === 3 && "lg:grid-cols-3",
    columns.desktop === 4 && "lg:grid-cols-4",
    className
  );

  return <div className={gridClasses}>{children}</div>;
}

/**
 * Responsive card component for dashboard items
 * Provides consistent styling and responsive behavior with dark theme
 */
export function MemberCard({
  children,
  className,
  hover = true,
}: {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <div
      className={cn(
        // Glassmorphism styling for dark theme
        "bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800",
        // Responsive padding
        "p-4 sm:p-6",
        // Hover effects (optional)
        hover && "hover:bg-gray-900/70 hover:border-gray-700",
        // Smooth transitions
        "transition-all duration-200 ease-in-out",
        className
      )}
    >
      {children}
    </div>
  );
}
