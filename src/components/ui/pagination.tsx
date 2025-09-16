'use client';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import { forwardRef, useEffect, useRef } from 'react';

interface PaginationProps {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    onPageChange: (page: number) => void;
    onPreviousPage?: () => void;
    onNextPage?: () => void;
    disabled?: boolean;
    showPageNumbers?: boolean;
    showItemCount?: boolean;
    maxVisiblePages?: number;
    className?: string;
    'aria-label'?: string;
}

interface PaginationItemProps {
    page: number;
    isActive?: boolean;
    disabled?: boolean;
    onClick: (page: number) => void;
    'aria-label'?: string;
}

const PaginationItem = forwardRef<HTMLButtonElement, PaginationItemProps>(
    ({ page, isActive, disabled, onClick, 'aria-label': ariaLabel, ...props }, ref) => {
        return (
            <Button
                ref={ref}
                variant={isActive ? 'default' : 'outline'}
                size="sm"
                disabled={disabled}
                onClick={() => onClick(page)}
                aria-label={ariaLabel || `Go to page ${page}`}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                    'min-w-[2.5rem] h-9',
                    isActive && 'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-500/20',
                    !isActive && 'bg-gray-800/50 border-gray-700/50 text-gray-300 hover:bg-gray-700/50 hover:text-white'
                )}
                {...props}
            >
                {page}
            </Button>
        );
    }
);

PaginationItem.displayName = 'PaginationItem';

const PaginationEllipsis = () => (
    <div className="flex h-9 w-9 items-center justify-center">
        <MoreHorizontal className="h-4 w-4 text-gray-400" />
        <span className="sr-only">More pages</span>
    </div>
);

export function Pagination({
    currentPage,
    totalPages,
    totalItems,
    itemsPerPage,
    onPageChange,
    onPreviousPage,
    onNextPage,
    disabled = false,
    showPageNumbers = true,
    showItemCount = true,
    maxVisiblePages = 7,
    className,
    'aria-label': ariaLabel = 'Pagination Navigation',
    ...props
}: PaginationProps) {
    const paginationRef = useRef<HTMLElement>(null);
    const hasPreviousPage = currentPage > 1;
    const hasNextPage = currentPage < totalPages;

    // Calculate visible page numbers
    const getVisiblePages = () => {
        if (totalPages <= maxVisiblePages) {
            return Array.from({ length: totalPages }, (_, i) => i + 1);
        }

        const halfVisible = Math.floor(maxVisiblePages / 2);
        let startPage = Math.max(1, currentPage - halfVisible);
        const endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

        // Adjust if we're near the end
        if (endPage - startPage + 1 < maxVisiblePages) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }

        const pages = [];

        // Always show first page
        if (startPage > 1) {
            pages.push(1);
            if (startPage > 2) {
                pages.push('ellipsis-start');
            }
        }

        // Add visible pages
        for (let i = startPage; i <= endPage; i++) {
            pages.push(i);
        }

        // Always show last page
        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                pages.push('ellipsis-end');
            }
            pages.push(totalPages);
        }

        return pages;
    };

    const visiblePages = getVisiblePages();

    // Calculate item range for current page
    const startItem = (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(currentPage * itemsPerPage, totalItems);

    // Handle keyboard navigation
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (!paginationRef.current?.contains(event.target as Node)) return;

            switch (event.key) {
                case 'ArrowLeft':
                    event.preventDefault();
                    if (hasPreviousPage && !disabled) {
                        onPreviousPage ? onPreviousPage() : onPageChange(currentPage - 1);
                    }
                    break;
                case 'ArrowRight':
                    event.preventDefault();
                    if (hasNextPage && !disabled) {
                        onNextPage ? onNextPage() : onPageChange(currentPage + 1);
                    }
                    break;
                case 'Home':
                    event.preventDefault();
                    if (currentPage !== 1 && !disabled) {
                        onPageChange(1);
                    }
                    break;
                case 'End':
                    event.preventDefault();
                    if (currentPage !== totalPages && !disabled) {
                        onPageChange(totalPages);
                    }
                    break;
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [currentPage, totalPages, hasPreviousPage, hasNextPage, disabled, onPageChange, onPreviousPage, onNextPage]);

    if (totalPages <= 1) {
        return null;
    }

    return (
        <nav
            ref={paginationRef}
            role="navigation"
            aria-label={ariaLabel}
            className={cn('flex flex-col items-center gap-4', className)}
            {...props}
        >
            {/* Item count display */}
            {showItemCount && (
                <div className="flex items-center gap-4 px-4 py-3 bg-gray-900/50 border border-gray-800/50 rounded-lg">
                    <span className="text-gray-400 text-sm">
                        Page {currentPage} of {totalPages}
                    </span>
                    <span className="text-gray-600">•</span>
                    <span className="text-gray-400 text-sm">
                        {startItem}-{endItem} of {totalItems} items
                    </span>
                </div>
            )}

            {/* Pagination controls */}
            <div className="flex items-center gap-2">
                {/* Previous button */}
                <Button
                    variant="outline"
                    size="sm"
                    disabled={!hasPreviousPage || disabled}
                    onClick={() => onPreviousPage ? onPreviousPage() : onPageChange(currentPage - 1)}
                    aria-label="Go to previous page"
                    className="flex items-center gap-2 px-4 bg-gray-800/50 border-gray-700/50 text-gray-300 hover:bg-gray-700/50 hover:text-white disabled:opacity-50"
                >
                    <ChevronLeft className="h-4 w-4" />
                    <span className="hidden sm:inline">Previous</span>
                </Button>

                {/* Page numbers */}
                {showPageNumbers && (
                    <div className="flex items-center gap-1" role="group" aria-label="Page numbers">
                        {visiblePages.map((page, index) => {
                            if (page === 'ellipsis-start' || page === 'ellipsis-end') {
                                return <PaginationEllipsis key={`ellipsis-${index}`} />;
                            }

                            return (
                                <PaginationItem
                                    key={page}
                                    page={page as number}
                                    isActive={page === currentPage}
                                    disabled={disabled}
                                    onClick={onPageChange}
                                />
                            );
                        })}
                    </div>
                )}

                {/* Next button */}
                <Button
                    variant="outline"
                    size="sm"
                    disabled={!hasNextPage || disabled}
                    onClick={() => onNextPage ? onNextPage() : onPageChange(currentPage + 1)}
                    aria-label="Go to next page"
                    className="flex items-center gap-2 px-4 bg-gray-800/50 border-gray-700/50 text-gray-300 hover:bg-gray-700/50 hover:text-white disabled:opacity-50"
                >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="h-4 w-4" />
                </Button>
            </div>

            {/* Screen reader announcements */}
            <div className="sr-only" aria-live="polite" aria-atomic="true">
                Page {currentPage} of {totalPages}, showing {startItem} to {endItem} of {totalItems} items
            </div>

            {/* Keyboard navigation instructions */}
            <div className="sr-only">
                Use arrow keys to navigate between pages, Home key for first page, End key for last page
            </div>
        </nav>
    );
}

export { PaginationEllipsis, PaginationItem };
