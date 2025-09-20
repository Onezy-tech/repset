'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import { SingleMessageModal } from '../../whatsapp';
import { api } from '../../../../trpc';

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
            status: string;
            currentPeriodEnd?: string | Date;
            nextBilling?: string | Date;
        };
        lastCheckIn?: string | Date;
        classesThisWeek?: number;
        totalVisits?: number;
    };
    isSelected: boolean;
    selectedMemberId: string | null;
    onSelect: (memberId: string) => void;
    onMemberClick: (memberId: string) => void;
    onSubscriptionManage?: (memberId: string) => void;
    onPaymentRecord?: (memberId: string) => void;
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
    gymId,
    index
}: MemberTableRowProps) {
    const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);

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
            <td className="px-6 py-4">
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
            <td className="px-6 py-4">
                <div className="flex items-center gap-3">
                    <img
                        src={member.avatar || '/gym-placeholder.svg'}
                        alt={member.name}
                        className="w-10 h-10 rounded-xl object-cover"
                    />
                    <div>
                        <div className="text-white font-medium">{member.name}</div>
                        <div className="text-gray-400 text-sm">{member.email}</div>
                    </div>
                </div>
            </td>
            <td className="px-6 py-4">
                <div>
                    <div className="text-white font-medium">{member.plan?.name || 'No Plan'}</div>
                    <div className="text-gray-400 text-sm">₹{member.plan?.price?.toLocaleString() || '0'}</div>
                </div>
            </td>
            <td className="px-6 py-4">
                <div className="flex items-center gap-2">
                    <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full border text-xs font-medium ${getStatusColor(member.subscription?.status || 'expired')}`}>
                        <i className={getStatusIcon(member.subscription?.status || 'expired')}></i>
                        {member.subscription?.status || 'expired'}
                    </div>
                    {paymentStatus && (
                        <i className={`${paymentStatus.icon} ${paymentStatus.color} text-sm`} title={`Payment ${paymentStatus.status}`}></i>
                    )}
                </div>
            </td>
            <td className="px-6 py-4">
                <div className="flex flex-col">
                    <div className="text-white text-sm">{formatDate(member.subscription?.nextBilling)}</div>
                    {paymentStatus && (
                        <div className={`text-xs ${paymentStatus.color} capitalize`}>
                            {paymentStatus.status.replace('-', ' ')}
                        </div>
                    )}
                </div>
            </td>
            <td className="px-6 py-4">
                <div className="text-white text-sm">{formatDateTime(member.lastCheckIn)}</div>
            </td>
            <td className="px-6 py-4">
                <div className="flex items-center gap-2">
                    <span className="text-white font-medium">{member.classesThisWeek || 0}</span>
                    {(member.classesThisWeek || 0) >= 3 && (
                        <i className="ri-fire-line text-red-400 text-sm"></i>
                    )}
                </div>
            </td>
            <td className="px-6 py-4">
                <div className="flex items-center gap-1">
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onMemberClick(member.id);
                        }}
                        className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-all duration-200"
                        title="View Profile"
                    >
                        <i className="ri-eye-line"></i>
                    </button>

                    {onSubscriptionManage && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onSubscriptionManage(member.id);
                            }}
                            className="p-1.5 text-gray-400 hover:text-purple-400 hover:bg-purple-500/10 rounded transition-all duration-200"
                            title="Manage Subscription"
                        >
                            <i className="ri-vip-crown-line"></i>
                        </button>
                    )}

                    {onPaymentRecord && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onPaymentRecord(member.id);
                            }}
                            className="p-1.5 text-gray-400 hover:text-green-400 hover:bg-green-500/10 rounded transition-all duration-200"
                            title="Record Payment"
                        >
                            <i className="ri-money-dollar-circle-line"></i>
                        </button>
                    )}

                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            if (isWhatsAppReady) {
                                setIsMessageModalOpen(true);
                            }
                        }}
                        disabled={!isWhatsAppReady}
                        className={`p-1.5 rounded transition-all duration-200 ${isWhatsAppReady
                                ? 'text-gray-400 hover:text-green-400 hover:bg-green-500/10'
                                : 'text-gray-600 cursor-not-allowed'
                            }`}
                        title={isWhatsAppReady ? 'Send WhatsApp Message' : 'WhatsApp not connected'}
                    >
                        <i className="ri-whatsapp-line"></i>
                    </button>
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