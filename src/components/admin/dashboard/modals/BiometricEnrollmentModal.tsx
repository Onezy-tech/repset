"use client";
import BiometricPanel from "@/components/admin/attendance/BiometricPanel";
import { api } from "@/trpc/provider";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";

interface BiometricEnrollmentModalProps {
    isOpen: boolean;
    onClose: () => void;
    gymId: string;
    preSelectedUserId?: string | null;
}

export default function BiometricEnrollmentModal({
    isOpen,
    onClose,
    gymId,
    preSelectedUserId,
}: BiometricEnrollmentModalProps) {
    // Fetch gym data to get the gym name
    const { data: gymResponse } = api.gym.byId.getGymById.useQuery(
        { id: gymId },
        { enabled: !!gymId && isOpen }
    );

    const gymName = gymResponse?.data?.name || "Gym";

    // Handle body scroll
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "unset";
        }

        return () => {
            document.body.style.overflow = "unset";
        };
    }, [isOpen]);

    // Handle keyboard navigation
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (!isOpen) return;

            if (event.key === "Escape") {
                onClose();
            }
        };

        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose]);

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-4"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-6xl max-h-[90vh] bg-gradient-to-br from-gray-900/95 to-gray-800/95 backdrop-blur-xl border border-gray-800/50 rounded-xl shadow-2xl overflow-hidden flex flex-col"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="biometric-enrollment-title"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between p-6 border-b border-gray-800/50">
                            <div>
                                <h2
                                    id="biometric-enrollment-title"
                                    className="text-xl sm:text-2xl font-bold text-white mb-1"
                                >
                                    Biometric Enrollment & Access Control
                                </h2>
                                <p className="text-gray-400 text-xs sm:text-sm">
                                    Manage fingerprint enrollment and door access
                                </p>
                            </div>
                            <motion.button
                                whileHover={{ scale: 1.05, rotate: 90 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={onClose}
                                className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200"
                            >
                                <i className="ri-close-line text-xl"></i>
                            </motion.button>
                        </div>

                        {/* Content */}
                        <div className="flex-1 p-6 overflow-y-auto scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600">
                            <BiometricPanel gymId={gymId} gymName={gymName} isModal={true} preSelectedUserId={preSelectedUserId} />
                        </div>

                        {/* Footer */}
                        <div className="flex items-center justify-between p-6 border-t border-gray-800/50 bg-gray-900/50">
                            <div className="text-xs sm:text-sm text-gray-400">
                                <i className="ri-information-line mr-1"></i>
                                Ensure the bridge device is online before enrollment
                            </div>
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={onClose}
                                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 text-sm"
                            >
                                Close
                            </motion.button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
