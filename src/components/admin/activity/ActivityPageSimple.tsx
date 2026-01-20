'use client';
import { motion } from 'framer-motion';

interface ActivityPageSimpleProps {
    gymId: string;
}

export default function ActivityPageSimple({ gymId }: ActivityPageSimpleProps) {
    return (
        <div className="space-y-6 sm:space-y-8">
            {/* Header */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
            >
                <div>
                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white mb-2">
                        Activity Center
                    </h1>
                    <p className="text-gray-400">
                        Monitor all gym activities, audit trails, and member interactions
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 whitespace-nowrap"
                    >
                        <i className="ri-download-line mr-2"></i>
                        Export
                    </motion.button>
                </div>
            </motion.div>

            {/* Placeholder Content */}
            <div className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6">
                <div className="text-center py-12">
                    <div className="text-gray-400 mb-4">
                        <i className="ri-pulse-line text-6xl"></i>
                    </div>
                    <h3 className="text-xl font-semibold text-white mb-2">Activity Center</h3>
                    <p className="text-gray-400 mb-4">
                        Comprehensive activity monitoring and audit system for gym ID: {gymId}
                    </p>
                    <div className="text-sm text-gray-500">
                        This page will show:
                        <ul className="mt-2 space-y-1">
                            <li>• Member check-ins and check-outs</li>
                            <li>• Payment transactions</li>
                            <li>• Member and staff invitations</li>
                            <li>• Revenue flow tracking</li>
                            <li>• Audit trails and activity logs</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
}