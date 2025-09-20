'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import { SingleMessageModal } from '../../whatsapp';
import { api } from '../../../../trpc';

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
    };
    isSelected: boolean;
    onSelect: (memberId: string) => void;
    onMemberClick: (memberId: string) => void;
    onSubscriptionManage?: (memberId: string) => void;
    onPaymentRecord?: (memberId: string) => void;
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
    gymId,
    index
}: MemberCardProps) {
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
        <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ scale: 1.02, y: -5 }}
            className={`relative bg-gradient-to-br from-gray-800/40 to-gray-900/40 backdrop-blur-xl border rounded-2xl p-6 transition-all duration-300 group ${isSelected
                ? 'border-red-500/50 ring-2 ring-red-500/20 shadow-xl shadow-red-500/10'
                : 'border-gray-700/50 hover:border-gray-600/50 hover:shadow-xl hover:shadow-gray-900/20'
                }`}
        >
            {/* Selection Checkbox */}
            <div className="absolute top-4 left-4 z-10">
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

            {/* Status Badge */}
            <div className="absolute top-4 right-4">
                <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full border text-xs font-medium ${getStatusColor(member.subscription?.status || 'expired')}`}>
                    <i className={getStatusIcon(member.subscription?.status || 'expired')}></i>
                    {member.subscription?.status || 'expired'}
                </div>
            </div>
            {/* Member Avatar & Info */}
            <div className="text-center mb-4 mt-8">
                <div className="relative inline-block">
                    <img
                        src={member.avatar || '/gym-placeholder.svg'}
                        alt={member.name}
                        className="w-20 h-20 rounded-2xl object-cover mx-auto border-2 border-gray-700/50 group-hover:border-red-500/30 transition-all duration-300"
                    />
                    {(member.classesThisWeek || 0) >= 3 && (
                        <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                            <i className="ri-fire-line text-white text-xs"></i>
                        </div>
                    )}
                </div>
                <h3 className="text-white font-bold text-lg mt-3 group-hover:text-red-400 transition-colors duration-300">
                    {member.name}
                </h3>
                <p className="text-gray-400 text-sm truncate">{member.email}</p>
            </div>

            {/* Plan Info */}
            <div className="bg-gray-800/30 rounded-xl p-4 mb-4">
                <div className="flex items-center justify-between">
                    <div>
                        <div className="text-white font-medium">{member.plan?.name || 'No Plan'}</div>
                        <div className="text-green-400 font-bold">
                            ₹{member.plan?.price?.toLocaleString() || '0'}
                        </div>
                    </div>
                    <div className="text-right">
                        <div className="text-gray-400 text-xs flex items-center gap-1">
                            Next Billing
                            {paymentStatus && (
                                <i className={`${paymentStatus.icon} ${paymentStatus.color} text-xs`}></i>
                            )}
                        </div>
                        <div className="text-white text-sm">
                            {formatDate(member.subscription?.nextBilling)}
                        </div>
                        {paymentStatus && (
                            <div className={`text-xs ${paymentStatus.color} capitalize`}>
                                {paymentStatus.status.replace('-', ' ')}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Activity Stats */}
            <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="text-center">
                    <div className="text-white font-bold text-lg">{member.classesThisWeek || 0}</div>
                    <div className="text-gray-400 text-xs">Classes/Week</div>
                </div>
                <div className="text-center">
                    <div className="text-white font-bold text-lg">{member.totalVisits || 0}</div>
                    <div className="text-gray-400 text-xs">Total Visits</div>
                </div>
                <div className="text-center">
                    <div className="text-white font-bold text-lg">
                        {formatDateTime(member.lastCheckIn).replace(' ago', '')}
                    </div>
                    <div className="text-gray-400 text-xs">Last Check-in</div>
                </div>
            </div>

            {/* Features Indicators */}
            <div className="flex items-center justify-center gap-4 mb-4">
                <div className={`flex items-center gap-1 text-xs ${member.hasMeasurements ? 'text-green-400' : 'text-gray-500'
                    }`}>
                    <i className="ri-ruler-line"></i>
                    <span>Body</span>
                </div>
                <div className={`flex items-center gap-1 text-xs ${member.hasDietPlan ? 'text-blue-400' : 'text-gray-500'
                    }`}>
                    <i className="ri-restaurant-line"></i>
                    <span>Diet</span>
                </div>
                <div className={`flex items-center gap-1 text-xs ${member.hasRoutine ? 'text-purple-400' : 'text-gray-500'
                    }`}>
                    <i className="ri-heart-pulse-line"></i>
                    <span>Routine</span>
                </div>
            </div>

            {/* Tags */}
            {
                member.tags && member.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-4">
                        {member.tags.slice(0, 2).map((tag, tagIndex) => (
                            <span
                                key={tagIndex}
                                className="px-2 py-0.5 bg-red-500/10 text-red-400 rounded-full text-xs border border-red-500/20"
                            >
                                {tag}
                            </span>
                        ))}
                        {member.tags.length > 2 && (
                            <span className="px-2 py-0.5 bg-gray-800/50 text-gray-400 rounded-full text-xs">
                                +{member.tags.length - 2}
                            </span>
                        )}
                    </div>
                )
            }

            {/* Action Buttons */}
            <div className="space-y-2">
                <div className="flex gap-2">
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onMemberClick(member.id);
                        }}
                        className="flex-1 px-3 py-2 bg-gray-800/50 hover:bg-gray-800 text-gray-300 hover:text-white rounded-lg text-sm transition-all duration-200 whitespace-nowrap"
                    >
                        <i className="ri-eye-line mr-2"></i>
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
                        className={`flex-1 px-3 py-2 rounded-lg text-sm transition-all duration-200 whitespace-nowrap ${isWhatsAppReady
                                ? 'bg-green-500/20 hover:bg-green-500/30 text-green-400'
                                : 'bg-gray-500/20 text-gray-500 cursor-not-allowed'
                            }`}
                        title={isWhatsAppReady ? 'Send WhatsApp Message' : 'WhatsApp not connected'}
                    >
                        <i className={`${isWhatsAppReady ? 'ri-whatsapp-line' : 'ri-whatsapp-line'} mr-2`}></i>
                        WhatsApp
                    </button>
                </div>

                {(onSubscriptionManage || onPaymentRecord) && (
                    <div className="flex gap-2">
                        {onSubscriptionManage && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onSubscriptionManage(member.id);
                                }}
                                className="flex-1 px-3 py-2 bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 rounded-lg text-sm transition-all duration-200 whitespace-nowrap"
                            >
                                <i className="ri-vip-crown-line mr-2"></i>
                                Subscription
                            </button>
                        )}

                        {onPaymentRecord && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onPaymentRecord(member.id);
                                }}
                                className="flex-1 px-3 py-2 bg-green-500/20 hover:bg-green-500/30 text-green-400 rounded-lg text-sm transition-all duration-200 whitespace-nowrap"
                            >
                                <i className="ri-money-dollar-circle-line mr-2"></i>
                                Payment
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