'use client';

import { motion } from 'framer-motion';

interface MemberMobileCardProps {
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
    index: number;
}

export default function MemberMobileCard({
    member,
    isSelected,
    selectedMemberId,
    onSelect,
    onMemberClick,
    index
}: MemberMobileCardProps) {
    const getStatusColor = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'active': return 'bg-green-500/20 text-green-400 border-green-500/30';
            case 'expired': return 'bg-red-500/20 text-red-400 border-red-500/30';
            case 'pending': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
            case 'suspended': return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
            default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
        }
    };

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
            key={member.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            onClick={() => onMemberClick(member.id)}
            className={`bg-gray-800/30 rounded-xl p-4 border border-gray-700/50 hover:border-gray-600/50 cursor-pointer transition-all duration-200 ${selectedMemberId === member.id ? 'border-red-500/30 bg-red-500/5' : ''
                }`}
        >
            <div className="flex items-start gap-4">
                <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={(e) => {
                        e.stopPropagation();
                        onSelect(member.id);
                    }}
                    className="mt-1 w-4 h-4 bg-gray-800 border-gray-600 rounded focus:ring-red-500 text-red-500"
                />
                <img
                    src={member.avatar || '/gym-placeholder.svg'}
                    alt={member.name}
                    className="w-12 h-12 rounded-xl object-cover"
                />
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                        <h3 className="text-white font-medium truncate">{member.name}</h3>
                        <div className={`px-2 py-0.5 rounded-full border text-xs font-medium ${getStatusColor(member.subscription?.status || 'expired')}`}>
                            {member.subscription?.status || 'expired'}
                        </div>
                    </div>
                    <p className="text-gray-400 text-sm truncate mb-2">{member.email}</p>
                    <div className="grid grid-cols-2 gap-4 text-xs">
                        <div>
                            <span className="text-gray-400">Plan:</span>
                            <div className="text-white font-medium">{member.plan?.name || 'No Plan'}</div>
                        </div>
                        <div>
                            <span className="text-gray-400">Next Billing:</span>
                            <div className="text-white">{formatDate(member.subscription?.nextBilling)}</div>
                        </div>
                        <div>
                            <span className="text-gray-400">Last Check-in:</span>
                            <div className="text-white">{formatDateTime(member.lastCheckIn)}</div>
                        </div>
                        <div>
                            <span className="text-gray-400">Classes/Week:</span>
                            <div className="flex items-center gap-1">
                                <span className="text-white font-medium">{member.classesThisWeek || 0}</span>
                                {(member.classesThisWeek || 0) >= 3 && (
                                    <i className="ri-fire-line text-red-400"></i>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
}