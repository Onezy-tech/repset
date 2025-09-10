'use client';
import { motion } from 'framer-motion';

interface KPICardsErrorProps {
    error: Error;
    onRetry: () => void;
}

export default function KPICardsError({ error, onRetry }: KPICardsErrorProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="bg-gradient-to-br from-red-900/20 to-red-800/20 backdrop-blur-xl border border-red-500/30 rounded-xl p-6"
        >
            <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
                    <i className="ri-error-warning-line text-red-400 text-2xl"></i>
                </div>

                <h3 className="text-lg font-semibold text-white mb-2">
                    Failed to Load KPI Data
                </h3>

                <p className="text-gray-400 text-sm mb-4">
                    {error.message || 'An error occurred while fetching dashboard metrics. Please try again.'}
                </p>

                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={onRetry}
                    className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200"
                >
                    <i className="ri-refresh-line mr-2"></i>
                    Retry
                </motion.button>
            </div>
        </motion.div>
    );
}