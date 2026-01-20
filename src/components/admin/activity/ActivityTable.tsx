'use client';
import { formatDistanceToNow } from 'date-fns';
import { motion } from 'framer-motion';

interface ActivityTableProps {
    activities: Array<{
        id: string;
        type: string;
        title: string;
        description: string;
        timestamp: Date;
        metadata?: Record<string, any>;
        status?: string;
    }>;
    selectedActivity: string | null;
    onSelectActivity: (id: string | null) => void;
}

export default function ActivityTable({ activities, selectedActivity, onSelectActivity }: ActivityTableProps) {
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

    const getIconColor = (type: string) => {
        const colors = {
            member_join: 'text-green-400',
            payment: 'text-yellow-400',
            checkin: 'text-blue-400',
            checkout: 'text-purple-400',
            staff_action: 'text-red-400',
            invite: 'text-cyan-400',
            biometric: 'text-orange-400',
            class_booking: 'text-pink-400',
            maintenance: 'text-gray-400',
            milestone: 'text-amber-400',
        };
        return colors[type as keyof typeof colors] || 'text-gray-400';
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
        <div className="overflow-x-auto">
            <table className="w-full">
                <thead>
                    <tr className="border-b border-gray-800/50">
                        <th className="text-left py-4 px-6 text-gray-400 font-medium text-sm">Activity</th>
                        <th className="text-left py-4 px-6 text-gray-400 font-medium text-sm">Description</th>
                        <th className="text-left py-4 px-6 text-gray-400 font-medium text-sm">Status</th>
                        <th className="text-left py-4 px-6 text-gray-400 font-medium text-sm">Time</th>
                        <th className="text-left py-4 px-6 text-gray-400 font-medium text-sm">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {activities.map((activity, index) => (
                        <motion.tr
                            key={activity.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3, delay: index * 0.02 }}
                            className={`border-b border-gray-800/30 hover:bg-gray-800/20 transition-colors duration-200 ${selectedActivity === activity.id ? 'bg-red-500/10' : ''
                                }`}
                        >
                            {/* Activity */}
                            <td className="py-4 px-6">
                                <div className="flex items-center space-x-3">
                                    <div className={`w-8 h-8 rounded-lg bg-gray-800/50 flex items-center justify-center ${getIconColor(activity.type)}`}>
                                        <i className={`${getActivityIcon(activity.type)} text-sm`}></i>
                                    </div>
                                    <div>
                                        <div className="text-white font-medium text-sm">{activity.title}</div>
                                        <div className="text-gray-400 text-xs capitalize">{activity.type.replace('_', ' ')}</div>
                                    </div>
                                </div>
                            </td>

                            {/* Description */}
                            <td className="py-4 px-6">
                                <div className="text-gray-300 text-sm max-w-xs truncate">
                                    {activity.description}
                                </div>
                            </td>

                            {/* Status */}
                            <td className="py-4 px-6">
                                {getStatusBadge(activity.status) || (
                                    <span className="text-gray-400 text-sm">-</span>
                                )}
                            </td>

                            {/* Time */}
                            <td className="py-4 px-6">
                                <div className="text-gray-300 text-sm">
                                    {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                                </div>
                                <div className="text-gray-500 text-xs">
                                    {new Date(activity.timestamp).toLocaleDateString()}
                                </div>
                            </td>

                            {/* Actions */}
                            <td className="py-4 px-6">
                                <div className="flex items-center space-x-2">
                                    <button
                                        onClick={() => onSelectActivity(
                                            selectedActivity === activity.id ? null : activity.id
                                        )}
                                        className="text-gray-400 hover:text-white transition-colors duration-200"
                                        title="View Details"
                                    >
                                        <i className={`${selectedActivity === activity.id ? 'ri-eye-off-line' : 'ri-eye-line'}`}></i>
                                    </button>

                                    {activity.metadata && (
                                        <button
                                            className="text-gray-400 hover:text-white transition-colors duration-200"
                                            title="Export Activity"
                                        >
                                            <i className="ri-download-line"></i>
                                        </button>
                                    )}
                                </div>
                            </td>
                        </motion.tr>
                    ))}
                </tbody>
            </table>

            {/* Expanded Details */}
            {selectedActivity && (
                <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="border-t border-gray-800/50 p-6 bg-gray-900/30"
                >
                    {(() => {
                        const activity = activities.find(a => a.id === selectedActivity);
                        if (!activity?.metadata) return null;

                        return (
                            <div>
                                <h4 className="text-white font-medium mb-4">Activity Metadata</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {Object.entries(activity.metadata).map(([key, value]) => (
                                        <div key={key} className="bg-gray-800/30 rounded-lg p-3">
                                            <div className="text-gray-400 text-xs uppercase tracking-wide mb-1">
                                                {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                                            </div>
                                            <div className="text-white text-sm font-mono">
                                                {typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })()}
                </motion.div>
            )}
        </div>
    );
}