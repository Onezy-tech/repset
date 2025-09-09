'use client';

import { motion } from 'framer-motion';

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
    index: number;
}

export default function MemberTableRow({
    member,
    isSelected,
    selectedMemberId,
    onSelect,
    onMemberClick,
    index
}: MemberTableRowProps) {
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
                <div className={`inline-flex px-2 py-1 rounded-full border text-xs font-medium ${getStatusColor(member.subscription?.status || 'expired')}`}>
                    {member.subscription?.status || 'expired'}
                </div>
            </td>
            <td className="px-6 py-4">
                <div className="text-white text-sm">{formatDate(member.subscription?.nextBilling)}</div>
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
                <div className="flex items-center gap-2">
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
                    <button
                        onClick={(e) => e.stopPropagation()}
                        className="p-1.5 text-gray-400 hover:text-blue-400 hover:bg-blue-500/10 rounded transition-all duration-200"
                        title="Send Message"
                    >
                        <i className="ri-mail-line"></i>
                    </button>
                    <button
                        onClick={(e) => e.stopPropagation()}
                        className="p-1.5 text-gray-400 hover:text-green-400 hover:bg-green-500/10 rounded transition-all duration-200"
                        title="More Actions"
                    >
                        <i className="ri-more-2-line"></i>
                    </button>
                </div>
            </td>
        </motion.tr>
    );
}