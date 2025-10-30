'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';

interface BulkActionsBarProps {
    selectedCount: number;
    onClearSelection: () => void;
    selectedPlans: string[];
}

export default function BulkActionsBar({
    selectedCount,
    onClearSelection,
    selectedPlans
}: BulkActionsBarProps) {
    const [isExporting, setIsExporting] = useState(false);
    const [showConfirmDialog, setShowConfirmDialog] = useState<string | null>(null);

    const handleExport = async () => {
        setIsExporting(true);
        // Simulate export
        await new Promise(resolve => setTimeout(resolve, 2000));
        setIsExporting(false);
        // Show success toast or notification
    };

    const handleBulkArchive = async () => {
        setShowConfirmDialog(null);
        // Bulk archive logic - you can implement this with your API
        console.log('Archiving plans:', selectedPlans);
    };

    const handleBulkDelete = async () => {
        setShowConfirmDialog(null);
        // Bulk delete logic - you can implement this with your API
        console.log('Deleting plans:', selectedPlans);
    };

    return (
        <>
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-red-500/10 backdrop-blur-sm border border-red-500/30 rounded-2xl p-4 sticky top-32 z-10"
            >
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                            <i className="ri-checkbox-circle-line text-red-400 text-xl"></i>
                            <span className="font-semibold text-white">
                                {selectedCount} plan{selectedCount !== 1 ? 's' : ''} selected
                            </span>
                        </div>
                        <button
                            onClick={onClearSelection}
                            className="text-red-400 hover:text-red-300 text-sm font-medium flex items-center gap-1"
                        >
                            <i className="ri-close-line"></i>
                            Clear Selection
                        </button>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Export */}
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={handleExport}
                            disabled={isExporting}
                            className="bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 px-4 py-2 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap disabled:opacity-50"
                        >
                            {isExporting ? (
                                <>
                                    <i className="ri-loader-4-line animate-spin"></i>
                                    Exporting...
                                </>
                            ) : (
                                <>
                                    <i className="ri-download-line"></i>
                                    Export CSV
                                </>
                            )}
                        </motion.button>

                        {/* Archive */}
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => setShowConfirmDialog('archive')}
                            className="bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/30 px-4 py-2 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap"
                        >
                            <i className="ri-archive-line"></i>
                            Archive
                        </motion.button>

                        {/* Delete */}
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => setShowConfirmDialog('delete')}
                            className="bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 px-4 py-2 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap"
                        >
                            <i className="ri-delete-bin-line"></i>
                            Delete
                        </motion.button>
                    </div>
                </div>
            </motion.div>

            {/* Confirmation Dialog */}
            {showConfirmDialog && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                    onClick={() => setShowConfirmDialog(null)}
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-gray-900 rounded-2xl border border-gray-800 p-6 max-w-md w-full"
                    >
                        <div className="flex items-center gap-4 mb-4">
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${showConfirmDialog === 'delete'
                                    ? 'bg-red-500/20 text-red-400'
                                    : 'bg-amber-500/20 text-amber-400'
                                }`}>
                                <i className={`text-xl ${showConfirmDialog === 'delete' ? 'ri-delete-bin-line' : 'ri-archive-line'
                                    }`}></i>
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-white">
                                    {showConfirmDialog === 'delete' ? 'Delete Plans' : 'Archive Plans'}
                                </h3>
                                <p className="text-gray-400 text-sm">
                                    {showConfirmDialog === 'delete'
                                        ? 'This action cannot be undone'
                                        : 'Plans will be hidden from members'
                                    }
                                </p>
                            </div>
                        </div>

                        <p className="text-gray-300 mb-6">
                            Are you sure you want to {showConfirmDialog} {selectedCount} selected plan{selectedCount !== 1 ? 's' : ''}?
                            {showConfirmDialog === 'delete' && (
                                <span className="block text-red-400 text-sm mt-2 font-medium">
                                    Warning: This will permanently remove the plans and cannot be undone.
                                </span>
                            )}
                        </p>

                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowConfirmDialog(null)}
                                className="flex-1 bg-gray-800 text-gray-300 px-4 py-2.5 rounded-xl font-medium hover:bg-gray-700 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={showConfirmDialog === 'delete' ? handleBulkDelete : handleBulkArchive}
                                className={`flex-1 px-4 py-2.5 rounded-xl font-medium transition-colors ${showConfirmDialog === 'delete'
                                        ? 'bg-red-500 hover:bg-red-600 text-white'
                                        : 'bg-amber-500 hover:bg-amber-600 text-white'
                                    }`}
                            >
                                {showConfirmDialog === 'delete' ? 'Delete Plans' : 'Archive Plans'}
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </>
    );
}