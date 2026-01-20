'use client';
import { formatDistanceToNow } from 'date-fns';
import { motion } from 'framer-motion';

interface ActivityCardProps {
    activity: {
        id: string;
        type: string;
        title: string;
        description: string;
        timestamp: Date;
        metadata?: Record<string, any>;
        status?: string;
    };
    index: number;
    isSelected: boolean;
    onSelect: () => void;
}

export default function ActivityCard({ activity, index, isSelected, onSelect }: ActivityCardProps) {
    const getActivityIcon = (type: string) => {
        const icons = {
            member_join: 'ri-user-add-line',
            payment: 'ri-money-dollar-circle-line',
            checkin: 'ri-login-box-line',
            checkout: 'ri-logout-box-line',
            staff_action: 'ri-user-star-line',
            invite: 'ri-mail-send-line',
            biometric: 'ri-fingerprint-line',
            class_booking: 'ri-calendar-event-line',
            maintenance: 'ri-tools-line',
            milestone: 'ri-trophy-line',
        };
        return icons[type as keyof typeof icons] || 'ri-pulse-line';
    };

    const getActivityColor = (type: string) => {
        const colors = {
            member_join: 'from-green-500/20 to-green-600/20 border-green-500/30',
            payment: 'from-yellow-500/20 to-yellow-600/20 border-yellow-500/30',
            checkin: 'from-blue-500/20 to-blue-600/20 border-blue-500/30',
            checkout: 'from-purple-500/20 to-purple-600/20 border-purple-500/30',
            staff_action: 'from-red-500/20 to-red-600/20 border-red-500/30',
            invite: 'from-cyan-500/20 to-cyan-600/20 border-cyan-500/30',
            biometric: 'from-orange-500/20 to-orange-600/20 border-orange-500/30',
            class_booking: 'from-pink-500/20 to-pink-600/20 border-pink-500/30',
            maintenance: 'from-gray-500/20 to-gray-600/20 border-gray-500/30',
            milestone: 'from-amber-500/20 to-amber-600/20 border-amber-500/30',
        };
        return colors[type as keyof typeof colors] || 'from-gray-500/20 to-gray-600/20 border-gray-500/30';
    };

    const getIconColor = (type: string) => {
        const colors = {
            member_join: 'bg-green-500/20 text-green-400',
            payment: 'bg-yellow-500/20 text-yellow-400',
            checkin: 'bg-blue-500/20 text-blue-400',
            checkout: 'bg-purple-500/20 text-purple-400',
            staff_action: 'bg-red-500/20 text-red-400',
            invite: 'bg-cyan-500/20 text-cyan-400',
            biometric: 'bg-orange-500/20 text-orange-400',
            class_booking: 'bg-pink-500/20 text-pink-400',
            maintenance: 'bg-gray-500/20 text-gray-400',
            milestone: 'bg-amber-500/20 text-amber-400',
        };
        return colors[type as keyof typeof colors] || 'bg-gray-500/20 text-gray-400';
    };

    const getStatusBadge = (status?: string) => {
        if (!status) return null;

        const statusConfig = {
            success: { color: 'bg-green-500/20 text-green-400', icon: 'ri-check-line' },
            pending: { color: 'bg-yellow-500/20 text-yellow-400', icon: 'ri-time-line' },
            failed: { color: 'bg-red-500/20 text-red-400', icon: 'ri-close-line' },
        };

        const config = statusConfig[status as keyof typeof statusConfig];
        if (!config) return null;

        return (
            <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs ${config.color}`}>
                <i className={`${config.icon} mr-1`}></i>
                {status.charAt(0).toUpperCase() + status.slice(1)}
            </div>
        );
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: index * 0.05 }}
            onClick={onSelect}
            className={`bg-gradient-to-br ${getActivityColor(activity.type)} backdrop-blur-xl border rounded-xl p-4 cursor-pointer transition-all duration-300 hover:scale-[1.02] ${isSelected ? 'ring-2 ring-red-500/50' : ''
                }`}
        >
            <div className="flex items-start space-x-4">
                {/* Icon */}
                <div className={`w-12 h-12 rounded-lg ${getIconColor(activity.type)} flex items-center justify-center flex-shrink-0`}>
                    <i className={`${getActivityIcon(activity.type)} text-xl`}></i>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-2">
                        <h3 className="text-white font-semibold text-sm truncate">
                            {activity.title}
                        </h3>
                        {getStatusBadge(activity.status)}
                    </div>

                    <p className="text-gray-300 text-sm mb-3 line-clamp-2">
                        {activity.description}
                    </p>

                    <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-400">
                            {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                        </span>

                        {activity.metadata && Object.keys(activity.metadata).length > 0 && (
                            <button className="text-gray-400 hover:text-white transition-colors duration-200">
                                <i className="ri-information-line"></i>
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Expanded Details */}
            {isSelected && activity.metadata && (
                <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-4 pt-4 border-t border-gray-700/50"
                >
                    <h4 className="text-white font-medium text-sm mb-2">Activity Details</h4>
                    <div className="space-y-1">
                        {Object.entries(activity.metadata).map(([key, value]) => (
                            <div key={key} className="flex justify-between text-xs">
                                <span className="text-gray-400 capitalize">
                                    {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}:
                                </span>
                                <span className="text-gray-300 font-mono">
                                    {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                                </span>
                            </div>
                        ))}
                    </div>
                </motion.div>
            )}
        </motion.div>
    );
}