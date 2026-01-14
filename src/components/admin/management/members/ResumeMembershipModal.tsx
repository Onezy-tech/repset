'use client';

import { api } from '@/trpc';
import { AnimatePresence, motion } from 'framer-motion';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

interface ResumeMembershipModalProps {
    isOpen: boolean;
    subscriptionId: string | null;
    memberName: string;
    pausedAt: Date | null;
    onClose: () => void;
    onSuccess: () => void;
}

export default function ResumeMembershipModal({
    isOpen,
    subscriptionId,
    memberName,
    pausedAt,
    onClose,
    onSuccess
}: ResumeMembershipModalProps) {
    const [extendByPausedDays, setExtendByPausedDays] = useState(true);
    const [isLoading, setIsLoading] = useState(false);

    const params = useParams();
    const gymId = params?.gymId as string;

    const resumeMutation = api.gym.subscriptionManagement.resumeSubscription.useMutation({
        onSuccess: () => {
            toast.success('Membership resumed successfully');
            onSuccess();
            handleClose();
        },
        onError: (error) => {
            toast.error(error.message || 'Failed to resume membership');
        }
    });

    const calculatePausedDays = () => {
        if (!pausedAt) return 0;
        const now = new Date();
        const paused = new Date(pausedAt);
        return Math.floor((now.getTime() - paused.getTime()) / (1000 * 60 * 60 * 24));
    };

    const handleResume = async () => {
        if (!subscriptionId) {
            toast.error('Subscription ID is missing');
            return;
        }

        setIsLoading(true);
        try {
            await resumeMutation.mutateAsync({
                gymId,
                subscriptionId,
                extendByPausedDays
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleClose = () => {
        setExtendByPausedDays(true);
        onClose();
    };

    const pausedDays = calculatePausedDays();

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
                        <div className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 border-b border-green-500/20 px-6 py-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center">
                                        <i className="ri-play-circle-line text-white text-xl"></i>
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold text-white">Resume Membership</h2>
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
                            {/* Pause Duration Info */}
                            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                                <div className="flex items-center gap-3">
                                    <i className="ri-time-line text-blue-400 text-xl"></i>
                                    <div>
                                        <p className="text-sm text-gray-400">Paused Duration</p>
                                        <p className="text-lg font-bold text-white">{pausedDays} days</p>
                                    </div>
                                </div>
                            </div>

                            {/* Extension Option */}
                            <div className="bg-gray-800/30 rounded-lg p-4 space-y-3">
                                <div className="flex items-start gap-3">
                                    <input
                                        type="checkbox"
                                        id="extendSubscription"
                                        checked={extendByPausedDays}
                                        onChange={(e) => setExtendByPausedDays(e.target.checked)}
                                        className="mt-1 w-4 h-4 rounded border-gray-600 bg-gray-700 text-green-500 focus:ring-2 focus:ring-green-500/20"
                                    />
                                    <label htmlFor="extendSubscription" className="flex-1 cursor-pointer">
                                        <p className="text-sm font-medium text-white">
                                            Extend subscription by paused duration
                                        </p>
                                        <p className="text-xs text-gray-400 mt-1">
                                            {extendByPausedDays
                                                ? `The subscription end date will be extended by ${pausedDays} days to compensate for the pause period.`
                                                : 'The subscription end date will remain unchanged.'
                                            }
                                        </p>
                                    </label>
                                </div>
                            </div>

                            {/* Info Box */}
                            <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4">
                                <div className="flex gap-3">
                                    <i className="ri-information-line text-green-400 text-xl flex-shrink-0 mt-0.5"></i>
                                    <div className="text-sm text-gray-300">
                                        <p className="font-medium text-green-400 mb-1">Resuming Membership</p>
                                        <p>The member will regain full access to the gym immediately after resuming.</p>
                                    </div>
                                </div>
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
                                onClick={handleResume}
                                disabled={isLoading}
                                className="flex-1 px-4 py-2.5 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 disabled:from-gray-600 disabled:to-gray-700 text-white rounded-lg transition-all duration-200 disabled:cursor-not-allowed font-medium"
                            >
                                {isLoading ? (
                                    <>
                                        <div className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full mr-2 inline-block"></div>
                                        Resuming...
                                    </>
                                ) : (
                                    <>
                                        <i className="ri-play-circle-line mr-2"></i>
                                        Resume Membership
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
