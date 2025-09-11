'use client';

import { motion } from 'framer-motion';

interface PaymentStatusFilterProps {
    selectedStatus: string | null;
    onStatusChange: (status: string | null) => void;
    className?: string;
}

export default function PaymentStatusFilter({
    selectedStatus,
    onStatusChange,
    className = ""
}: PaymentStatusFilterProps) {
    const statusOptions = [
        { value: null, label: 'All Payments', icon: 'ri-money-dollar-circle-line', color: 'text-gray-400' },
        { value: 'current', label: 'Current', icon: 'ri-check-line', color: 'text-green-400' },
        { value: 'due-soon', label: 'Due Soon', icon: 'ri-alarm-warning-line', color: 'text-yellow-400' },
        { value: 'overdue', label: 'Overdue', icon: 'ri-error-warning-line', color: 'text-red-400' },
        { value: 'no-billing', label: 'No Billing', icon: 'ri-question-line', color: 'text-gray-400' },
    ];

    return (
        <div className={`bg-gray-800/50 rounded-lg p-1 ${className}`}>
            <div className="flex flex-wrap gap-1">
                {statusOptions.map((option) => (
                    <motion.button
                        key={option.value || 'all'}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => onStatusChange(option.value)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 whitespace-nowrap ${selectedStatus === option.value
                                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                                : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                            }`}
                    >
                        <i className={`${option.icon} ${option.color}`}></i>
                        {option.label}
                    </motion.button>
                ))}
            </div>
        </div>
    );
}