"use client";

import { api } from "@/trpc/provider";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { toast } from "sonner";

interface DeleteMemberModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
    member: {
        id: string;
        name: string;
        email: string;
        inviteStatus: 'pending' | 'accepted' | 'expired' | 'direct' | 'queried';
        inviteId?: string;
    };
    gymId: string;
}

export default function DeleteMemberModal({
    isOpen,
    onClose,
    onSuccess,
    member,
    gymId,
}: DeleteMemberModalProps) {
    const [isDeleting, setIsDeleting] = useState(false);
    const [reason, setReason] = useState("");

    // Soft delete member mutation
    const softDeleteMutation = api.gym.memberInvites.softDeleteMember.useMutation({
        onSuccess: () => {
            toast.success("Member removed successfully");
            onSuccess?.();
            onClose();
        },
        onError: (error: any) => {
            toast.error(error.message || "Failed to remove member");
        },
    });

    // Delete invite mutation (for pending invites)
    const deleteInviteMutation = api.gym.memberInvites.deleteInvite.useMutation({
        onSuccess: () => {
            toast.success("Invite deleted successfully");
            onSuccess?.();
            onClose();
        },
        onError: (error: any) => {
            toast.error(error.message || "Failed to delete invite");
        },
    });

    const handleDelete = async () => {
        setIsDeleting(true);

        try {
            if (member.inviteStatus === 'pending' && member.inviteId) {
                // Delete pending invite
                await deleteInviteMutation.mutateAsync({
                    inviteId: member.inviteId,
                });
            } else {
                // Soft delete accepted member
                await softDeleteMutation.mutateAsync({
                    memberId: member.id,
                    gymId,
                    reason: reason || undefined,
                });
            }
        } catch (error) {
            // Error handled by mutation
        } finally {
            setIsDeleting(false);
        }
    };

    if (!isOpen) return null;

    const isPendingInvite = member.inviteStatus === 'pending';

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-[9998] flex items-center justify-center p-4"
                onClick={onClose}
            >
                <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-md bg-gradient-to-br from-gray-900/95 to-gray-800/95 backdrop-blur-xl border border-red-500/20 rounded-2xl shadow-2xl overflow-hidden"
                >
                    {/* Header */}
                    <div className="flex items-center gap-4 p-6 border-b border-gray-800/50">
                        <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center">
                            <i className="ri-delete-bin-line text-red-400 text-2xl"></i>
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-white">
                                {isPendingInvite ? 'Delete Invite' : 'Remove Member'}
                            </h2>
                            <p className="text-gray-400 text-sm mt-1">
                                This action cannot be undone
                            </p>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="p-6 space-y-4">
                        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
                            <p className="text-white font-medium mb-2">
                                {isPendingInvite
                                    ? 'Are you sure you want to delete this invite?'
                                    : 'Are you sure you want to remove this member?'}
                            </p>
                            <p className="text-gray-400 text-sm">
                                <span className="font-medium text-white">{member.name}</span>
                                <br />
                                {member.email}
                            </p>
                        </div>

                        {!isPendingInvite && (
                            <>
                                <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                                    <div className="flex items-start gap-2">
                                        <i className="ri-information-line text-blue-400 mt-0.5"></i>
                                        <div className="flex-1">
                                            <p className="text-blue-400 text-sm font-medium">
                                                Soft Delete
                                            </p>
                                            <p className="text-gray-400 text-xs mt-1">
                                                The member will be removed from your gym, but all historical data (payments, subscriptions, attendance) will be preserved for your records.
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-white font-medium mb-2 text-sm">
                                        Reason for Removal (Optional)
                                    </label>
                                    <textarea
                                        value={reason}
                                        onChange={(e) => setReason(e.target.value)}
                                        placeholder="e.g., Member requested cancellation, Moved to another location..."
                                        rows={3}
                                        className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 resize-none"
                                    />
                                </div>
                            </>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="flex items-center gap-3 p-6 border-t border-gray-800/50">
                        <button
                            onClick={onClose}
                            disabled={isDeleting}
                            className="flex-1 px-4 py-3 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 font-medium disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleDelete}
                            disabled={isDeleting}
                            className="flex-1 px-4 py-3 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-all duration-200 font-medium disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            {isDeleting ? (
                                <>
                                    <i className="ri-loader-4-line animate-spin"></i>
                                    {isPendingInvite ? 'Deleting...' : 'Removing...'}
                                </>
                            ) : (
                                <>
                                    <i className="ri-delete-bin-line"></i>
                                    {isPendingInvite ? 'Delete Invite' : 'Remove Member'}
                                </>
                            )}
                        </button>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
