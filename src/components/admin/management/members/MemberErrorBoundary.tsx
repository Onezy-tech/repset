'use client';

import React, { Component, ReactNode } from 'react';

interface Props {
    children: ReactNode;
    fallback?: ReactNode;
    onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

interface State {
    hasError: boolean;
    error?: Error;
}

export class MemberErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Member component error:', error, errorInfo);
        this.props.onError?.(error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            if (this.props.fallback) {
                return this.props.fallback;
            }

            return (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-red-500/20 rounded-full flex items-center justify-center">
                            <i className="ri-error-warning-line text-red-400"></i>
                        </div>
                        <div>
                            <div className="text-red-400 font-medium">Error Loading Member Data</div>
                            <div className="text-gray-400 text-sm">
                                Some member information could not be displayed. Please refresh the page.
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

// Hook for handling financial data errors
export function useFinancialDataErrorHandler() {
    const handleFinancialError = (error: unknown, context: string) => {
        // Could integrate with error reporting service here
    };

    const safeCalculateOutstanding = (
        planPrice?: number,
        totalPaid?: number,
        fallback: number = 0
    ): number => {
        try {
            if (typeof planPrice !== 'number' || typeof totalPaid !== 'number') {
                return fallback;
            }
            return Math.max(0, planPrice - totalPaid);
        } catch (error) {
            handleFinancialError(error, 'calculateOutstanding');
            return fallback;
        }
    };

    const safeFormatCurrency = (amount?: number, fallback: string = '₹0'): string => {
        try {
            if (typeof amount !== 'number' || isNaN(amount)) {
                return fallback;
            }
            return `₹${amount.toLocaleString()}`;
        } catch (error) {
            handleFinancialError(error, 'formatCurrency');
            return fallback;
        }
    };

    const safeGetDiscountInfo = (member: any) => {
        try {
            return {
                hasDiscount: Boolean(member?.hasDiscount && member?.discountAmount > 0),
                discountAmount: typeof member?.discountAmount === 'number' ? member.discountAmount : 0,
                discountType: member?.discountType || null,
                originalPrice: typeof member?.originalPlanPrice === 'number' ? member.originalPlanPrice : 0,
            };
        } catch (error) {
            handleFinancialError(error, 'getDiscountInfo');
            return {
                hasDiscount: false,
                discountAmount: 0,
                discountType: null,
                originalPrice: 0,
            };
        }
    };

    const safeGetInviteStatus = (member: any): {
        status: 'pending' | 'accepted' | 'expired' | 'direct' | 'queried';
        date?: string | Date;
        acceptedDate?: string | Date;
    } => {
        try {
            const status = member?.inviteStatus;
            if (['pending', 'accepted', 'expired', 'direct', 'queried'].includes(status)) {
                return {
                    status,
                    date: member?.inviteDate,
                    acceptedDate: member?.inviteAcceptedDate,
                };
            }
            return { status: 'direct' };
        } catch (error) {
            handleFinancialError(error, 'getInviteStatus');
            return { status: 'direct' };
        }
    };

    return {
        handleFinancialError,
        safeCalculateOutstanding,
        safeFormatCurrency,
        safeGetDiscountInfo,
        safeGetInviteStatus,
    };
}

// Loading skeleton components
export function FinancialDataSkeleton() {
    return (
        <div className="animate-pulse">
            <div className="h-4 bg-gray-700 rounded w-16 mb-1"></div>
            <div className="h-3 bg-gray-800 rounded w-12"></div>
        </div>
    );
}

export function MemberCardSkeleton() {
    return (
        <div className="bg-gray-800/40 border border-gray-700/50 rounded-2xl p-6 animate-pulse">
            <div className="flex justify-between items-start mb-4">
                <div className="w-4 h-4 bg-gray-700 rounded"></div>
                <div className="space-y-2">
                    <div className="w-16 h-6 bg-gray-700 rounded-full"></div>
                    <div className="w-14 h-6 bg-gray-700 rounded-full"></div>
                </div>
            </div>

            <div className="text-center mb-4">
                <div className="w-20 h-20 bg-gray-700 rounded-2xl mx-auto mb-3"></div>
                <div className="w-24 h-5 bg-gray-700 rounded mx-auto mb-2"></div>
                <div className="w-32 h-4 bg-gray-800 rounded mx-auto"></div>
            </div>

            <div className="bg-gray-800/30 rounded-xl p-4 mb-4">
                <div className="space-y-3">
                    <div className="flex justify-between">
                        <div className="w-16 h-4 bg-gray-700 rounded"></div>
                        <div className="w-20 h-4 bg-gray-700 rounded"></div>
                    </div>
                    <div className="w-full h-px bg-gray-700"></div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <div className="w-16 h-3 bg-gray-800 rounded"></div>
                            <div className="w-12 h-4 bg-gray-700 rounded"></div>
                        </div>
                        <div className="space-y-1">
                            <div className="w-16 h-3 bg-gray-800 rounded"></div>
                            <div className="w-12 h-4 bg-gray-700 rounded"></div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-4">
                {[1, 2, 3].map((i) => (
                    <div key={i} className="text-center">
                        <div className="w-8 h-5 bg-gray-700 rounded mx-auto mb-1"></div>
                        <div className="w-12 h-3 bg-gray-800 rounded mx-auto"></div>
                    </div>
                ))}
            </div>

            <div className="space-y-2">
                <div className="flex gap-2">
                    <div className="flex-1 h-8 bg-gray-700 rounded-lg"></div>
                    <div className="flex-1 h-8 bg-gray-700 rounded-lg"></div>
                </div>
                <div className="flex gap-2">
                    <div className="flex-1 h-8 bg-gray-700 rounded-lg"></div>
                    <div className="flex-1 h-8 bg-gray-700 rounded-lg"></div>
                </div>
            </div>
        </div>
    );
}

export function MemberTableRowSkeleton() {
    return (
        <tr className="border-b border-gray-800/30 animate-pulse">
            <td className="px-6 py-4">
                <div className="w-4 h-4 bg-gray-700 rounded"></div>
            </td>
            <td className="px-6 py-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gray-700 rounded-xl"></div>
                    <div className="space-y-1">
                        <div className="w-24 h-4 bg-gray-700 rounded"></div>
                        <div className="w-32 h-3 bg-gray-800 rounded"></div>
                    </div>
                </div>
            </td>
            <td className="px-6 py-4">
                <div className="space-y-1">
                    <div className="w-16 h-4 bg-gray-700 rounded"></div>
                    <div className="w-12 h-3 bg-gray-800 rounded"></div>
                </div>
            </td>
            <td className="px-6 py-4">
                <div className="w-16 h-6 bg-gray-700 rounded-full"></div>
            </td>
            <td className="px-6 py-4">
                <div className="w-20 h-4 bg-gray-700 rounded"></div>
            </td>
            <td className="px-6 py-4">
                <div className="w-16 h-6 bg-gray-700 rounded-full"></div>
            </td>
            <td className="px-6 py-4">
                <div className="w-16 h-4 bg-gray-700 rounded"></div>
            </td>
            <td className="px-6 py-4">
                <div className="w-12 h-4 bg-gray-700 rounded"></div>
            </td>
            <td className="px-6 py-4">
                <div className="w-8 h-4 bg-gray-700 rounded"></div>
            </td>
            <td className="px-6 py-4">
                <div className="flex gap-1">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="w-7 h-7 bg-gray-700 rounded"></div>
                    ))}
                </div>
            </td>
        </tr>
    );
}