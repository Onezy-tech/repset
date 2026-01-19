'use client';

import { motion } from 'framer-motion';

interface EmptyStaffStateProps {
    onInviteStaff?: () => void;
}

export default function EmptyStaffState({ onInviteStaff }: EmptyStaffStateProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex flex-col items-center justify-center py-16 px-4"
        >
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-8 max-w-md w-full text-center">
                {/* Icon */}
                <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                    <i className="ri-team-line text-3xl text-blue-400"></i>
                </div>

                {/* Title */}
                <h3 className="text-xl font-semibold text-white mb-3">
                    Build Your Team
                </h3>

                {/* Description */}
                <p className="text-gray-400 mb-6 leading-relaxed">
                    Start managing your gym staff by inviting team members. You can assign roles,
                    track attendance, and manage payroll all in one place.
                </p>

                {/* Action Buttons */}
                <div className="space-y-3">
                    <button
                        onClick={onInviteStaff}
                        className="w-full px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                    >
                        <i className="ri-user-add-line text-lg"></i>
                        Invite Staff Member
                    </button>

                    <button className="w-full px-6 py-3 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg font-medium transition-colors">
                        Learn More
                    </button>
                </div>

                {/* Features Preview */}
                <div className="mt-8 pt-6 border-t border-gray-700/50">
                    <p className="text-sm text-gray-500 mb-4">What you can do with staff management:</p>
                    <div className="grid grid-cols-2 gap-3 text-xs text-gray-400">
                        <div className="flex items-center gap-2">
                            <i className="ri-check-line text-green-400"></i>
                            <span>Role Assignment</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <i className="ri-check-line text-green-400"></i>
                            <span>Attendance Tracking</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <i className="ri-check-line text-green-400"></i>
                            <span>Payroll Management</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <i className="ri-check-line text-green-400"></i>
                            <span>Performance Analytics</span>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
}