'use client';

import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { api } from '../../../../trpc';
import { SingleMessageModal } from '../../whatsapp';
import { useFinancialDataErrorHandler } from './MemberErrorBoundary';

interface MemberTableRowProps {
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
            id?: string;
            status: string;
            currentPeriodEnd?: string | Date;
            nextBilling?: string | Date;
            pausedAt?: Date;
        };
        lastCheckIn?: string | Date;
        classesThisWeek?: number;
        totalVisits?: number;
        // New financial fields
        outstandingAmount: number;
        totalPaid: number;
        originalPlanPrice: number;
        discountAmount?: number;
        hasDiscount: boolean;
        // Payment history for tooltips
        paymentHistory?: Array<{
            id: string;
            amount: number;
            date: string | Date;
            status: string;
            method?: string;
        }>;
        lastPaymentDate?: string | Date;
        nextBillingDate?: string | Date;
        // New invite fields
        inviteStatus: 'pending' | 'accepted' | 'expired' | 'direct' | 'queried';
        inviteDate?: string | Date;
        inviteAcceptedDate?: string | Date;
    };
    isSelected: boolean;
    selectedMemberId: string | null;
    onSelect: (memberId: string) => void;
    onMemberClick: (memberId: string) => void;
    onSubscriptionManage?: (memberId: string) => void;
    onPaymentRecord?: (memberId: string) => void;
    onBiometricEnroll?: (memberId: string) => void;
    onPauseMembership?: (subscriptionId: string, memberName: string) => void;
    onResumeMembership?: (subscriptionId: string, memberName: string, pausedAt?: Date) => void;
    gymId: string;
    index: number;
}

export default function MemberTableRow({
    member,
    isSelected,
    selectedMemberId,
    onSelect,
    onMemberClick,
    onSubscriptionManage,
    onPaymentRecord,
    onBiometricEnroll,
    onPauseMembership,
    onResumeMembership,
    gymId,
    index
}: MemberTableRowProps) {
    const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [isBiometricModalOpen, setIsBiometricModalOpen] = useState(false);
    const [financialDataError, setFinancialDataError] = useState<string | null>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);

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

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsDropdownOpen(false);
            }
        };

        if (isDropdownOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isDropdownOpen]);

    // Extract name from email
    const getEmailName = (email: string) => {
        if (!email) return '';
        const name = email.split('@')[0] || '';
        return name.length > 12 ? name.substring(0, 12) + '...' : name;
    };

    const getStatusColor = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'active': return 'bg-green-500/20 text-green-400 border-green-500/30';
            case 'expired': return 'bg-red-500/20 text-red-400 border-red-500/30';
            case 'inactive': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
            case 'suspended': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
            case 'paused': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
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
            case 'paused': return 'ri-pause-circle-line';
            case 'cancelled': return 'ri-close-circle-line';
            case 'pending': return 'ri-time-line';
            default: return 'ri-question-line';
        }
    };

    const getInviteStatusColor = (status: 'pending' | 'accepted' | 'expired' | 'direct' | 'queried') => {
        switch (status) {
            case 'accepted': return 'bg-green-500/20 text-green-400 border-green-500/30';
            case 'pending': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
            case 'expired': return 'bg-red-500/20 text-red-400 border-red-500/30';
            case 'direct': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
            case 'queried': return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
            default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
        }
    };

    const getInviteStatusIcon = (status: 'pending' | 'accepted' | 'expired' | 'direct' | 'queried') => {
        switch (status) {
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
        <motion.tr
            key={member.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className={`border-b border-gray-800/30 hover:bg-gray-800/20 transition-all duration-200 ${selectedMemberId === member.id ? 'bg-red-500/5' : ''
                }`}
        >
            <td className="px-4 py-3">
                <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={(e) => {
                        e.stopPropagation();
                        onSelect(member.id);
                    }}
                    className="w-4 h-4 bg-gray-800 border-gray-600 rounded focus:ring-red-500 text-red-500"
                />
            </td>
            <td className="px-4 py-3">
                <div className="flex items-center gap-2.5">
                    <img
                        src={member.avatar || '/gym-placeholder.svg'}
                        alt={member.name}
                        className="w-9 h-9 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                        <div className="text-white font-medium text-sm truncate">{member.name}</div>
                        <div className="text-gray-400 text-xs truncate" title={member.email}>
                            {getEmailName(member.email)}
                        </div>
                    </div>
                </div>
            </td>
            <td className="px-4 py-3">
                <div>
                    <div className="text-white font-medium text-sm">{member.plan?.name || 'No Plan'}</div>
                    <div className="text-gray-400 text-xs">₹{member.plan?.price?.toLocaleString() || '0'}</div>
                </div>
            </td>
            <td className="px-4 py-3">
                <div className="flex items-center gap-1.5">
                    {member.inviteStatus === 'queried' ? (
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-medium bg-gray-500/20 text-gray-400 border-gray-500/30">
                            <i className="ri-question-line text-xs"></i>
                            <span>N/A</span>
                        </div>
                    ) : (
                        <>
                            <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-medium ${getStatusColor(member.subscription?.status || 'expired')}`}>
                                <i className={`${getStatusIcon(member.subscription?.status || 'expired')} text-xs`}></i>
                                <span className="capitalize">{member.subscription?.status || 'expired'}</span>
                            </div>
                            {paymentStatus && (
                                <i className={`${paymentStatus.icon} ${paymentStatus.color} text-xs`} title={`Payment ${paymentStatus.status}`}></i>
                            )}
                        </>
                    )}
                </div>
            </td>
            <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                    {(() => {
                        try {
                            // Use the correctly calculated outstanding amount from the service with enhanced validation
                            const outstandingAmount = typeof member.outstandingAmount === 'number'
                                ? Math.max(0, member.outstandingAmount)
                                : 0;

                            // Additional validation: check if the value is a valid number
                            const validOutstandingAmount = isNaN(outstandingAmount) ? 0 : outstandingAmount;

                            if (validOutstandingAmount > 0) {
                                // Prepare financial breakdown for tooltip
                                const breakdown = {
                                    lines: [
                                        {
                                            label: 'Plan Price',
                                            value: safeFormatCurrency(member.plan?.price || 0),
                                            className: 'text-gray-300'
                                        },
                                        {
                                            label: 'Total Paid',
                                            value: safeFormatCurrency(member.totalPaid || 0),
                                            className: 'text-blue-400'
                                        },
                                        ...(member.hasDiscount && member.discountAmount ? [{
                                            label: 'Discount',
                                            value: safeFormatCurrency(member.discountAmount),
                                            className: 'text-yellow-400'
                                        }] : []),
                                        {
                                            label: 'Outstanding',
                                            value: safeFormatCurrency(validOutstandingAmount),
                                            className: 'text-red-400 font-bold'
                                        }
                                    ]
                                };

                                return (
                                    <div className="flex items-center gap-1 group relative">
                                        <i className="ri-error-warning-line text-red-400 text-xs"></i>
                                        <span className="text-red-400 font-medium text-sm">
                                            {safeFormatCurrency(validOutstandingAmount)}
                                        </span>
                                        {/* Enhanced Tooltip with Financial Breakdown */}
                                        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-800 text-white text-xs rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-10">
                                            <div className="text-center">
                                                <div className="font-medium mb-2">Financial Breakdown</div>
                                                {breakdown.lines.map((line, idx) => (
                                                    <div key={idx} className={`flex justify-between gap-4 ${line.className || 'text-gray-300'}`}>
                                                        <span>{line.label}:</span>
                                                        <span className="font-medium">{line.value}</span>
                                                    </div>
                                                ))}
                                                {member.lastPaymentDate && (
                                                    <div className="text-gray-400 mt-2 pt-2 border-t border-gray-700">
                                                        Last Payment: {new Date(member.lastPaymentDate).toLocaleDateString()}
                                                    </div>
                                                )}
                                                {member.nextBillingDate && (
                                                    <div className="text-gray-400">
                                                        Next Due: {new Date(member.nextBillingDate).toLocaleDateString()}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-800"></div>
                                        </div>
                                    </div>
                                );
                            } else {
                                return (
                                    <div className="flex items-center gap-1 group relative">
                                        <i className="ri-check-line text-green-400 text-xs"></i>
                                        <span className="text-green-400 font-medium text-sm">Paid</span>
                                        {/* Tooltip for fully paid members */}
                                        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-800 text-white text-xs rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-10">
                                            <div className="text-center">
                                                <div className="font-medium text-green-400 mb-2">Fully Paid</div>
                                                <div className="flex justify-between gap-4 text-gray-300">
                                                    <span>Plan Price:</span>
                                                    <span className="font-medium">{safeFormatCurrency(member.plan?.price || 0)}</span>
                                                </div>
                                                <div className="flex justify-between gap-4 text-blue-400">
                                                    <span>Total Paid:</span>
                                                    <span className="font-medium">{safeFormatCurrency(member.totalPaid || 0)}</span>
                                                </div>
                                                {member.hasDiscount && member.discountAmount && member.discountAmount > 0 && (
                                                    <div className="flex justify-between gap-4 text-yellow-400 mt-1">
                                                        <span>Discount:</span>
                                                        <span className="font-medium">{safeFormatCurrency(member.discountAmount)}</span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-800"></div>
                                        </div>
                                    </div>
                                );
                            }
                        } catch (error) {
                            handleFinancialError(error, 'MemberTableRow outstanding amount');
                            return (
                                <div className="flex items-center gap-1">
                                    <i className="ri-error-warning-line text-yellow-400 text-xs"></i>
                                    <span className="text-yellow-400 font-medium text-xs">Error</span>
                                </div>
                            );
                        }
                    })()}
                </div>
            </td>
            <td className="px-4 py-3">
                <div className="flex items-center gap-1.5 group relative">
                    {(() => {
                        try {
                            const inviteInfo = safeGetInviteStatus(member);
                            return (
                                <>
                                    <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-medium ${getInviteStatusColor(inviteInfo.status)}`}>
                                        <i className={`${getInviteStatusIcon(inviteInfo.status)} text-xs`}></i>
                                        <span className="capitalize">{inviteInfo.status.charAt(0).toUpperCase() + inviteInfo.status.slice(1)}</span>
                                    </div>
                                    {/* Tooltip */}
                                    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-800 text-white text-xs rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-10">
                                        <div className="text-center">
                                            <div className="font-medium">Invite Status</div>
                                            {inviteInfo.date && (
                                                <div className="text-gray-300 mt-1">
                                                    Invited: {formatDate(inviteInfo.date)}
                                                </div>
                                            )}
                                            {inviteInfo.acceptedDate && (
                                                <div className="text-gray-300">
                                                    Accepted: {formatDate(inviteInfo.acceptedDate)}
                                                </div>
                                            )}
                                            {inviteInfo.status === 'direct' && (
                                                <div className="text-gray-300 mt-1">
                                                    Added directly without invitation
                                                </div>
                                            )}
                                            {inviteInfo.status === 'expired' && (
                                                <div className="text-gray-300 mt-1">
                                                    Invitation expired after 7 days
                                                </div>
                                            )}
                                        </div>
                                        <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-800"></div>
                                    </div>
                                </>
                            );
                        } catch (error) {
                            handleFinancialError(error, 'MemberTableRow invite status');
                            return (
                                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-medium bg-gray-500/20 text-gray-400 border-gray-500/30">
                                    <i className="ri-question-line text-xs"></i>
                                    <span>Unknown</span>
                                </div>
                            );
                        }
                    })()}
                </div>
            </td>
            <td className="px-4 py-3">
                <div className="text-white text-sm">{formatDate(member.subscription?.nextBilling)}</div>
                {paymentStatus && (
                    <div className={`text-xs ${paymentStatus.color} capitalize mt-0.5`}>
                        {paymentStatus.status.replace('-', ' ')}
                    </div>
                )}
            </td>
            <td className="px-4 py-3">
                <div className="text-white text-sm">{formatDateTime(member.lastCheckIn)}</div>
            </td>
            <td className="px-4 py-3">
                <div className="relative" ref={dropdownRef}>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsDropdownOpen(!isDropdownOpen);
                        }}
                        className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-all duration-200"
                        title="Actions"
                    >
                        <i className="ri-more-2-fill"></i>
                    </button>

                    {/* Dropdown Menu */}
                    {isDropdownOpen && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: -10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: -10 }}
                            transition={{ duration: 0.15 }}
                            className="absolute right-0 mt-1 w-48 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-50 overflow-hidden"
                        >
                            <div className="py-1">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onMemberClick(member.id);
                                        setIsDropdownOpen(false);
                                    }}
                                    className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors duration-150 flex items-center gap-2"
                                >
                                    <i className="ri-eye-line text-blue-400"></i>
                                    View Profile
                                </button>

                                {onSubscriptionManage && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onSubscriptionManage(member.id);
                                            setIsDropdownOpen(false);
                                        }}
                                        className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors duration-150 flex items-center gap-2"
                                    >
                                        <i className="ri-vip-crown-line text-purple-400"></i>
                                        Manage Subscription
                                    </button>
                                )}

                                {onPaymentRecord && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onPaymentRecord(member.id);
                                            setIsDropdownOpen(false);
                                        }}
                                        className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors duration-150 flex items-center gap-2"
                                    >
                                        <i className="ri-money-dollar-circle-line text-green-400"></i>
                                        Record Payment
                                    </button>
                                )}

                                {onBiometricEnroll && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onBiometricEnroll(member.id);
                                            setIsDropdownOpen(false);
                                        }}
                                        className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors duration-150 flex items-center gap-2"
                                    >
                                        <i className="ri-fingerprint-line text-indigo-400"></i>
                                        Enroll Biometric
                                    </button>
                                )}

                                {/* Pause/Resume Membership */}
                                {member.subscription?.status === 'ACTIVE' && onPauseMembership && member.subscription?.id && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onPauseMembership(member.subscription!.id!, member.name);
                                            setIsDropdownOpen(false);
                                        }}
                                        className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors duration-150 flex items-center gap-2"
                                    >
                                        <i className="ri-pause-circle-line text-orange-400"></i>
                                        Pause Membership
                                    </button>
                                )}

                                {member.subscription?.status === 'PAUSED' && onResumeMembership && member.subscription?.id && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onResumeMembership(member.subscription!.id!, member.name, member.subscription?.pausedAt);
                                            setIsDropdownOpen(false);
                                        }}
                                        className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors duration-150 flex items-center gap-2"
                                    >
                                        <i className="ri-play-circle-line text-green-400"></i>
                                        Resume Membership
                                    </button>
                                )}

                                <div className="border-t border-gray-700 my-1"></div>

                                {/* Resend Invite - Only for pending members */}
                                {member.inviteStatus === 'pending' && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            // Trigger resend invite
                                            const event = new CustomEvent('resendInvite', { detail: { memberId: member.id } });
                                            window.dispatchEvent(event);
                                            setIsDropdownOpen(false);
                                        }}
                                        className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors duration-150 flex items-center gap-2"
                                    >
                                        <i className="ri-mail-send-line text-blue-400"></i>
                                        Resend Invite
                                    </button>
                                )}

                                {/* Send Invite - Only for queried members */}
                                {member.inviteStatus === 'queried' && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            // Trigger send invite for queried member
                                            const event = new CustomEvent('sendInviteToQuery', { detail: { memberId: member.id } });
                                            window.dispatchEvent(event);
                                            setIsDropdownOpen(false);
                                        }}
                                        className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors duration-150 flex items-center gap-2"
                                    >
                                        <i className="ri-mail-send-line text-green-400"></i>
                                        Send Invite
                                    </button>
                                )}

                                {/* Edit Details - Only for pending and queried members */}
                                {(member.inviteStatus === 'pending' || member.inviteStatus === 'queried') && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            // Trigger edit member
                                            const event = new CustomEvent('editMember', { detail: { memberId: member.id } });
                                            window.dispatchEvent(event);
                                            setIsDropdownOpen(false);
                                        }}
                                        className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors duration-150 flex items-center gap-2"
                                    >
                                        <i className="ri-edit-line text-yellow-400"></i>
                                        Edit Details
                                    </button>
                                )}

                                {/* Send Requery - For all members */}
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        // Trigger send requery
                                        const event = new CustomEvent('sendRequery', { detail: { memberId: member.id } });
                                        window.dispatchEvent(event);
                                        setIsDropdownOpen(false);
                                    }}
                                    className="w-full px-4 py-2 text-left text-sm text-purple-400 hover:bg-gray-700 hover:text-purple-300 transition-colors duration-150 flex items-center gap-2"
                                >
                                    <i className="ri-mail-send-line"></i>
                                    Send Requery
                                </button>

                                <div className="border-t border-gray-700 my-1"></div>

                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (isWhatsAppReady) {
                                            setIsMessageModalOpen(true);
                                            setIsDropdownOpen(false);
                                        }
                                    }}
                                    disabled={!isWhatsAppReady}
                                    className={`w-full px-4 py-2 text-left text-sm transition-colors duration-150 flex items-center gap-2 ${isWhatsAppReady
                                        ? 'text-gray-300 hover:bg-gray-700 hover:text-white'
                                        : 'text-gray-600 cursor-not-allowed'
                                        }`}
                                    title={isWhatsAppReady ? 'Send WhatsApp Message' : 'WhatsApp not connected'}
                                >
                                    <i className="ri-whatsapp-line text-green-400"></i>
                                    {isWhatsAppReady ? 'Send WhatsApp' : 'WhatsApp Unavailable'}
                                </button>
                            </div>
                        </motion.div>
                    )}
                </div>
            </td>

            {/* WhatsApp Message Modal */}
            <SingleMessageModal
                isOpen={isMessageModalOpen}
                onClose={() => setIsMessageModalOpen(false)}
                gymId={gymId}
                memberId={member.id}
                memberName={member.name}
                memberPhone={member.phone}
            />
        </motion.tr>
    );
}