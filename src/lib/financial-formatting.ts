/**
 * Financial Formatting Utilities
 * 
 * Provides consistent formatting for financial data across all frontend components.
 * Requirements: 16.1, 16.2, 16.3, 16.5, 16.9
 */

/**
 * Format currency value in Indian Rupees
 */
export function formatCurrency(value: number | null | undefined): string {
    if (value === null || value === undefined || isNaN(value)) {
        return '₹0';
    }

    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
}

/**
 * Format number with thousand separators
 */
export function formatNumber(value: number | null | undefined): string {
    if (value === null || value === undefined || isNaN(value)) {
        return '0';
    }

    return new Intl.NumberFormat('en-IN').format(value);
}

/**
 * Format percentage value
 */
export function formatPercentage(value: number | null | undefined, decimals: number = 1): string {
    if (value === null || value === undefined || isNaN(value)) {
        return '0%';
    }

    return `${value.toFixed(decimals)}%`;
}

/**
 * Format percentage change with sign
 */
export function formatPercentageChange(value: number | null | undefined): string {
    if (value === null || value === undefined || isNaN(value)) {
        return '0%';
    }

    const sign = value >= 0 ? '+' : '';
    return `${sign}${value.toFixed(1)}%`;
}

/**
 * Get color class for financial status
 */
export function getFinancialStatusColor(outstanding: number): {
    textColor: string;
    bgColor: string;
    borderColor: string;
    icon: string;
} {
    if (outstanding <= 0) {
        return {
            textColor: 'text-green-400',
            bgColor: 'bg-green-500/20',
            borderColor: 'border-green-500/30',
            icon: 'ri-check-line'
        };
    } else {
        return {
            textColor: 'text-red-400',
            bgColor: 'bg-red-500/20',
            borderColor: 'border-red-500/30',
            icon: 'ri-error-warning-line'
        };
    }
}

/**
 * Format financial breakdown for tooltips
 */
export interface FinancialBreakdown {
    planPrice: number;
    totalPaid: number;
    outstandingAmount: number;
    discountAmount?: number;
    originalPlanPrice?: number;
    hasDiscount: boolean;
}

export function formatFinancialBreakdown(breakdown: FinancialBreakdown): {
    lines: Array<{ label: string; value: string; className?: string }>;
} {
    const lines: Array<{ label: string; value: string; className?: string }> = [];

    // Show original price if there's a discount
    if (breakdown.hasDiscount && breakdown.originalPlanPrice && breakdown.originalPlanPrice > 0) {
        lines.push({
            label: 'Original Price',
            value: formatCurrency(breakdown.originalPlanPrice),
            className: 'line-through text-gray-400'
        });

        if (breakdown.discountAmount && breakdown.discountAmount > 0) {
            lines.push({
                label: 'Discount',
                value: `-${formatCurrency(breakdown.discountAmount)}`,
                className: 'text-green-400'
            });
        }

        lines.push({
            label: 'Discounted Price',
            value: formatCurrency(breakdown.planPrice),
            className: 'text-yellow-400'
        });
    } else {
        lines.push({
            label: 'Plan Price',
            value: formatCurrency(breakdown.planPrice)
        });
    }

    lines.push({
        label: 'Total Paid',
        value: formatCurrency(breakdown.totalPaid),
        className: 'text-blue-400'
    });

    lines.push({
        label: 'Outstanding',
        value: formatCurrency(breakdown.outstandingAmount),
        className: breakdown.outstandingAmount > 0 ? 'text-red-400 font-bold' : 'text-green-400'
    });

    return { lines };
}

/**
 * Calculate payment collection rate
 */
export function calculateCollectionRate(totalPaid: number, totalExpected: number): number {
    if (totalExpected === 0) return 0;
    return (totalPaid / totalExpected) * 100;
}

/**
 * Format date consistently
 */
export function formatDate(dateInput: string | Date | undefined | null): string {
    if (!dateInput) return 'N/A';

    const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;

    if (isNaN(date.getTime())) return 'N/A';

    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
}

/**
 * Format date and time consistently
 */
export function formatDateTime(dateInput: string | Date | undefined | null): string {
    if (!dateInput) return 'Never';

    const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;

    if (isNaN(date.getTime())) return 'Never';

    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 24) {
        return `${diffInHours}h ago`;
    } else {
        return formatDate(dateInput);
    }
}

/**
 * Validate financial data
 */
export function validateFinancialData(data: {
    planPrice?: number;
    totalPaid?: number;
    outstandingAmount?: number;
}): boolean {
    const planPrice = data.planPrice ?? 0;
    const totalPaid = data.totalPaid ?? 0;
    const outstandingAmount = data.outstandingAmount ?? 0;

    // All values should be non-negative
    if (planPrice < 0 || totalPaid < 0 || outstandingAmount < 0) {
        return false;
    }

    // Outstanding should not exceed plan price
    if (outstandingAmount > planPrice) {
        return false;
    }

    // Total paid should not exceed plan price (unless there are overpayments)
    // This is a soft validation - we allow overpayments but flag them

    return true;
}

/**
 * Get financial summary text
 */
export function getFinancialSummaryText(
    outstandingAmount: number,
    totalPaid: number,
    planPrice: number
): string {
    if (outstandingAmount <= 0) {
        return 'Fully Paid';
    } else if (totalPaid === 0) {
        return 'Payment Pending';
    } else if (totalPaid < planPrice) {
        return 'Partially Paid';
    } else {
        return 'Outstanding';
    }
}
