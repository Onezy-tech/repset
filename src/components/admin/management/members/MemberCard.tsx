'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import { api } from '../../../../trpc';
import { SingleMessageModal } from '../../whatsapp';
import { MemberErrorBoundary, useFinancialDataErrorHandler } from './MemberErrorBoundary';

interface PaymentSummary {
    id: string;
    amount: number;
    date: string | Date;
    status: string;
    method?: string;
}

interface MemberCardProps {
    member: {
        id: string;
        name: string;
        email: string;
        phone?: string;
        avatar?: string;
        plan?: {
            id: string;
            name: string;
            price: number;
            duration: string;
        };
        subscription?: {
            status: string;
            currentPeriodEnd?: string | Date;
            nextBilling?: string | Date;
        };
        lastCheckIn?: string | Date;
        classesThisWeek?: number;
        totalVisits?: number;
        hasMeasurements?: boolean;
        hasDietPlan?: boolean;
        hasRoutine?: boolean;
        tags?: string[];

        // New financial fields
        outstandingAmount: number;
        totalPaid: number;
        originalPlanPrice: number;
        discountAmount?: number;
        discountType?: 'PERCENTAGE' | 'FIXED';
        hasDiscount: boolean;

        // New invite fields
        inviteStatus: 'pending' | 'accepted' | 'expired' | 'direct' | 'queried';
        inviteDate?: string | Date;
        inviteAcceptedDate?: string | Date;

        // Updated payment info
        paymentHistory?: PaymentSummary[];
        lastPaymentDate?: string | Date;
        nextBillingDate?: string | Date;
    };
    isSelected: boolean;
    onSelect: (memberId: string) => void;
    onMemberClick: (memberId: string) => void;
    onSubscriptionManage?: (memberId: string) => void;
    onPaymentRecord?: (memberId: string) => void;
    onBiometricEnroll?: (memberId: string) => void;
    gymId: string;
    index: number;
}

export default function MemberCard({
    member,
    isSelected,
    onSelect,
    onMemberClick,
    onSubscriptionManage,
    onPaymentRecord,
    onBiometricEnroll,
    gymId,
    index
}: MemberCardProps) {
    const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);

    // Error handling hooks
    const {
        safeCalculateOutstanding,
        safeFormatCurrency,
        safeGetDiscountInfo,
        safeGetInviteStatus,
        handleFinancialError
    } = useFinancialDataErrorHandler();

    // Check WhatsApp connection status
    const { data: whatsappStatus } = api.admin.whatsapp.isReady.useQuery(
        { gymId },
        { enabled: !!gymId }
    );

    const isWhatsAppReady = whatsappStatus?.success && whatsappStatus.data.isReady;

    const getStatusColor = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'active': return 'bg-green-500/20 text-green-400 border-green-500/30';
            case 'expired': return 'bg-red-500/20 text-red-400 border-red-500/30';
            case 'inactive': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
            case 'suspended': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
            case 'cancelled': return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
            case 'pending': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
            default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'active': return 'ri-checkbox-circle-line';
            case 'expired': return 'ri-close-circle-line';
            case 'inactive': return 'ri-pause-circle-line';
            case 'suspended': return 'ri-forbid-line';
            case 'cancelled': return 'ri-close-circle-line';
            case 'pending': return 'ri-time-line';
            default: return 'ri-question-line';
        }
    };

    const getInviteStatusColor = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'accepted': return 'bg-green-500/20 text-green-400 border-green-500/30';
            case 'pending': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
            case 'expired': return 'bg-red-500/20 text-red-400 border-red-500/30';
            case 'direct': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
            case 'queried': return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
            default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
        }
    };

    const getInviteStatusIcon = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'accepted': return 'ri-check-line';
            case 'pending': return 'ri-time-line';
            case 'expired': return 'ri-close-line';
            case 'direct': return 'ri-user-add-line';
            case 'queried': return 'ri-question-line';
            default: return 'ri-question-line';
        }
    };

    const getPaymentStatus = () => {
        if (!member.subscription?.nextBilling) return null;

        const nextBilling = new Date(member.subscription.nextBilling);
        const now = new Date();
        const daysUntilBilling = Math.ceil((nextBilling.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

        if (daysUntilBilling < 0) {
            return { status: 'overdue', color: 'text-red-400', icon: 'ri-error-warning-line' };
        } else if (daysUntilBilling <= 7) {
            return { status: 'due-soon', color: 'text-yellow-400', icon: 'ri-alarm-warning-line' };
        } else {
            return { status: 'current', color: 'text-green-400', icon: 'ri-check-line' };
        }
    };

    const paymentStatus = getPaymentStatus();

    const formatDate = (dateInput: string | Date | undefined | null) => {
        if (!dateInput) return 'N/A';
        const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    };

    const formatDateTime = (dateInput: string | Date | undefined | null) => {
        if (!dateInput) return 'Never';
        const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
        const now = new Date();
        const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

        if (diffInHours < 24) {
            return `${diffInHours}h ago`;
        } else {
            return formatDate(dateInput);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ scale: 1.02, y: -5 }}
            className={`relative bg-gradient-to-br from-gray-800/40 to-gray-900/40 backdrop-blur-xl border rounded-xl p-4 transition-all duration-300 group ${isSelected
                ? 'border-red-500/50 ring-2 ring-red-500/20 shadow-xl shadow-red-500/10'
                : 'border-gray-700/50 hover:border-gray-600/50 hover:shadow-xl hover:shadow-gray-900/20'
                }`}
        >
            {/* Selection Checkbox */}
            <div className="absolute top-3 left-3 z-10">
                <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={(e) => {
                        e.stopPropagation();
                        onSelect(member.id);
                    }}
                    className="w-4 h-4 bg-gray-800 border-gray-600 rounded focus:ring-red-500 text-red-500"
                />
            </div>

            {/* Status Badges */}
            <div className="absolute top-3 right-3 flex flex-col gap-1.5 items-end">
                <div className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-xs font-medium ${getStatusColor(member.subscription?.status || 'expired')}`}>
                    <i className={`${getStatusIcon(member.subscription?.status || 'expired')} text-xs`}></i>
                    <span className="capitalize text-xs">{member.subscription?.status || 'expired'}</span>
                </div>

                {/* Invite Status Badge */}
                {(() => {
                    try {
                        const inviteInfo = safeGetInviteStatus(member);
                        return (
                            <div className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-xs font-medium ${getInviteStatusColor(inviteInfo.status)}`}>
                                <i className={`${getInviteStatusIcon(inviteInfo.status)} text-xs`}></i>
                                <span className="capitalize text-xs">{inviteInfo.status}</span>
                            </div>
                        );
                    } catch (error) {
                        handleFinancialError(error, 'MemberCard invite status badge');
                        return null;
                    }
                })()}
            </div>
            {/* Member Avatar & Info */}
            <div className="text-center mb-3 mt-6">
                <div className="relative inline-block">
                    <img
                        src={member.avatar || '/gym-placeholder.svg'}
                        alt={member.name}
                        className="w-16 h-16 rounded-xl object-cover mx-auto border-2 border-gray-700/50 group-hover:border-red-500/30 transition-all duration-300"
                    />
                </div>
                <h3 className="text-white font-semibold text-base mt-2 group-hover:text-red-400 transition-colors duration-300 truncate">
                    {member.name}
                </h3>
                <p className="text-gray-400 text-xs truncate">{member.email.split('@')[0]}</p>
            </div>

            {/* Plan Info */}
            <MemberErrorBoundary
                fallback={
                    <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-2 mb-3">
                        <span className="text-red-400 text-xs">Error loading plan</span>
                    </div>
                }
            >
                <div className="bg-gray-800/30 rounded-lg p-3 mb-3 space-y-2">
                    <div className="flex items-center justify-between">
                        <div className="text-white font-medium text-sm">{member.plan?.name || 'No Plan'}</div>
                        <div className="text-green-400 font-bold text-sm">
                            {safeFormatCurrency(member.plan?.price)}
                        </div>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-400">Next Billing</span>
                        <div className="flex items-center gap-1">
                            <span className="text-white">{formatDate(member.subscription?.nextBilling)}</span>
                            {paymentStatus && (
                                <i className={`${paymentStatus.icon} ${paymentStatus.color}`}></i>
                            )}
                        </div>
                    </div>

                    {/* Outstanding Amount */}
                    <div className="flex items-center justify-between pt-2 border-t border-gray-700/30">
                        <span className="text-gray-400 text-xs">Outstanding</span>
                        {(() => {
                            try {
                                const outstandingAmount = typeof member.outstandingAmount === 'number'
                                    ? Math.max(0, member.outstandingAmount)
                                    : 0;
                                const validOutstandingAmount = isNaN(outstandingAmount) ? 0 : outstandingAmount;

                                if (validOutstandingAmount > 0) {
                                    return (
                                        <div className="font-semibold text-xs flex items-center gap-1 text-red-400">
                                            <i className="ri-error-warning-line"></i>
                                            {safeFormatCurrency(validOutstandingAmount)}
                                        </div>
                                    );
                                } else {
                                    return (
                                        <div className="font-semibold text-xs flex items-center gap-1 text-green-400">
                                            <i className="ri-check-line"></i>
                                            Paid
                                        </div>
                                    );
                                }
                            } catch (error) {
                                handleFinancialError(error, 'MemberCard outstanding amount');
                                return (
                                    <span className="text-yellow-400 text-xs">Error</span>
                                );
                            }
                        })()}
                    </div>
                </div>
            </MemberErrorBoundary>

            {/* Activity Stats */}
            <div className="grid grid-cols-3 gap-2 mb-3 text-center">
                <div>
                    <div className="text-white font-semibold text-sm">{member.classesThisWeek || 0}</div>
                    <div className="text-gray-400 text-xs">Classes/Week</div>
                </div>
                <div>
                    <div className="text-white font-semibold text-sm">{member.totalVisits || 0}</div>
                    <div className="text-gray-400 text-xs">Total Visits</div>
                </div>
                <div>
                    <div className="text-white font-semibold text-xs truncate">
                        {formatDateTime(member.lastCheckIn)}
                    </div>
                    <div className="text-gray-400 text-xs">Last Check-in</div>
                </div>
            </div>


            {/* Action Buttons */}
            <div className="space-y-1.5">
                <div className="flex gap-1.5">
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onMemberClick(member.id);
                        }}
                        className="flex-1 px-2.5 py-1.5 bg-gray-800/50 hover:bg-gray-800 text-gray-300 hover:text-white rounded-lg text-xs transition-all duration-200 flex items-center justify-center gap-1.5"
                    >
                        <i className="ri-eye-line"></i>
                        View
                    </button>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            if (isWhatsAppReady) {
                                setIsMessageModalOpen(true);
                            }
                        }}
                        disabled={!isWhatsAppReady}
                        className={`flex-1 px-2.5 py-1.5 rounded-lg text-xs transition-all duration-200 flex items-center justify-center gap-1.5 ${isWhatsAppReady
                            ? 'bg-green-500/20 hover:bg-green-500/30 text-green-400'
                            : 'bg-gray-500/20 text-gray-500 cursor-not-allowed'
                            }`}
                        title={isWhatsAppReady ? 'Send WhatsApp Message' : 'WhatsApp not connected'}
                    >
                        <i className="ri-whatsapp-line"></i>
                        WhatsApp
                    </button>
                </div>

                {(onSubscriptionManage || onPaymentRecord || onBiometricEnroll) && (
                    <div className="flex gap-1.5">
                        {onSubscriptionManage && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onSubscriptionManage(member.id);
                                }}
                                className="flex-1 px-2.5 py-1.5 bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 rounded-lg text-xs transition-all duration-200 flex items-center justify-center gap-1.5"
                            >
                                <i className="ri-vip-crown-line"></i>
                                Subscription
                            </button>
                        )}

                        {onPaymentRecord && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onPaymentRecord(member.id);
                                }}
                                className="flex-1 px-2.5 py-1.5 bg-green-500/20 hover:bg-green-500/30 text-green-400 rounded-lg text-xs transition-all duration-200 flex items-center justify-center gap-1.5"
                            >
                                <i className="ri-money-dollar-circle-line"></i>
                                Payment
                            </button>
                        )}

                        {onBiometricEnroll && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onBiometricEnroll(member.id);
                                }}
                                className="flex-1 px-2.5 py-1.5 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-400 rounded-lg text-xs transition-all duration-200 flex items-center justify-center gap-1.5"
                            >
                                <i className="ri-fingerprint-line"></i>
                                Biometric
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* WhatsApp Message Modal */}
            <SingleMessageModal
                isOpen={isMessageModalOpen}
                onClose={() => setIsMessageModalOpen(false)}
                gymId={gymId}
                memberId={member.id}
                memberName={member.name}
                memberPhone={member.phone}
            />
        </motion.div >
    );
}