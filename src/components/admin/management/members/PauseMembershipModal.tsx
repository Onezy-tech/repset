'use client';

import { api } from '@/trpc';
import { AnimatePresence, motion } from 'framer-motion';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

interface PauseMembershipModalProps {
    isOpen: boolean;
    subscriptionId: string | null;
    memberName: string;
    onClose: () => void;
    onSuccess: () => void;
}

export default function PauseMembershipModal({
    isOpen,
    subscriptionId,
    memberName,
    onClose,
    onSuccess
}: PauseMembershipModalProps) {
    const [reason, setReason] = useState('');
    const [pauseEndDate, setPauseEndDate] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const params = useParams();
    const gymId = params?.gymId as string;

    const pauseMutation = api.gym.subscriptionManagement.pauseSubscription.useMutation({
        onSuccess: () => {
            toast.success('Membership paused successfully');
            onSuccess();
            handleClose();
        },
        onError: (error) => {
            toast.error(error.message || 'Failed to pause membership');
        }
    });

    const handlePause = async () => {
        if (!subscriptionId || !reason.trim()) {
            toast.error('Please provide a reason for pausing');
            return;
        }

        setIsLoading(true);
        try {
            await pauseMutation.mutateAsync({
                gymId,
                subscriptionId,
                reason: reason.trim(),
                pauseEndDate: pauseEndDate ? new Date(pauseEndDate) : undefined
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleClose = () => {
        setReason('');
        setPauseEndDate('');
        onClose();
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={handleClose}
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                    />

                    {/* Modal */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="relative w-full max-w-md bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 rounded-2xl shadow-2xl border border-gray-700/50 overflow-hidden"
                    >
                        {/* Header */}
                        <div className="bg-gradient-to-r from-orange-500/10 to-yellow-500/10 border-b border-orange-500/20 px-6 py-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-yellow-500 flex items-center justify-center">
                                        <i className="ri-pause-circle-line text-white text-xl"></i>
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold text-white">Pause Membership</h2>
                                        <p className="text-sm text-gray-400">{memberName}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={handleClose}
                                    className="text-gray-400 hover:text-white transition-colors"
                                >
                                    <i className="ri-close-line text-2xl"></i>
                                </button>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="p-6 space-y-4">
                            <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-4">
                                <div className="flex gap-3">
                                    <i className="ri-information-line text-orange-400 text-xl flex-shrink-0 mt-0.5"></i>
                                    <div className="text-sm text-gray-300">
                                        <p className="font-medium text-orange-400 mb-1">About Pausing</p>
                                        <p>Pausing a membership temporarily suspends access. You can optionally set an end date for automatic resumption.</p>
                                    </div>
                                </div>
                            </div>

                            {/* Reason */}
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">
                                    Reason for Pause <span className="text-red-400">*</span>
                                </label>
                                <textarea
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value)}
                                    rows={3}
                                    className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all duration-200 resize-none"
                                    placeholder="e.g., Medical leave, Travel, Personal reasons..."
                                />
                            </div>

                            {/* Pause End Date (Optional) */}
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">
                                    Resume Date (Optional)
                                </label>
                                <input
                                    type="date"
                                    value={pauseEndDate}
                                    onChange={(e) => setPauseEndDate(e.target.value)}
                                    min={new Date().toISOString().split('T')[0]}
                                    className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all duration-200"
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                    Leave empty to pause indefinitely (manual resume required)
                                </p>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="bg-gray-800/30 px-6 py-4 flex gap-3">
                            <button
                                onClick={handleClose}
                                disabled={isLoading}
                                className="flex-1 px-4 py-2.5 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handlePause}
                                disabled={isLoading || !reason.trim()}
                                className="flex-1 px-4 py-2.5 bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 disabled:from-gray-600 disabled:to-gray-700 text-white rounded-lg transition-all duration-200 disabled:cursor-not-allowed font-medium"
                            >
                                {isLoading ? (
                                    <>
                                        <div className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full mr-2 inline-block"></div>
                                        Pausing...
                                    </>
                                ) : (
                                    <>
                                        <i className="ri-pause-circle-line mr-2"></i>
                                        Pause Membership
                                    </>
                                )}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
