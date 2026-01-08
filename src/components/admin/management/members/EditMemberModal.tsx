"use client";

import { api } from "@/trpc/provider";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { toast } from "sonner";

interface EditMemberModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
    member: {
        id: string;
        name: string;
        email: string;
        phone?: string;
        inviteStatus: 'pending' | 'accepted' | 'expired' | 'direct' | 'queried';
        inviteId?: string;
    };
    gymId: string;
}

export default function EditMemberModal({
    isOpen,
    onClose,
    onSuccess,
    member,
    gymId,
}: EditMemberModalProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        name: member.name,
        email: member.email,
        phone: member.phone || "",
    });
    const [errors, setErrors] = useState<{
        name?: string;
        email?: string;
        phone?: string;
    }>({});

    // Update member mutation (for accepted members)
    const updateMemberMutation = api.gym.members.updateMember.useMutation({
        onSuccess: () => {
            toast.success("Member details updated successfully!");
            onSuccess?.();
            onClose();
        },
        onError: (error: any) => {
            toast.error(error.message || "Failed to update member details");
        },
    });

    // Update invite mutation (for pending invites)
    const updateInviteMutation = api.gym.memberInvites.updateInvite.useMutation({
        onSuccess: () => {
            toast.success("Invite details updated successfully!");
            onSuccess?.();
            onClose();
        },
        onError: (error: any) => {
            toast.error(error.message || "Failed to update invite details");
        },
    });

    useEffect(() => {
        if (isOpen) {
            setFormData({
                name: member.name,
                email: member.email,
                phone: member.phone || "",
            });
            setErrors({});
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "unset";
        }

        return () => {
            document.body.style.overflow = "unset";
        };
    }, [isOpen, member]);

    const validateForm = (): boolean => {
        const newErrors: typeof errors = {};

        if (!formData.name.trim()) {
            newErrors.name = "Name is required";
        }

        if (!formData.email.trim()) {
            newErrors.email = "Email is required";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = "Please enter a valid email";
        }

        if (!formData.phone.trim()) {
            newErrors.phone = "Phone is required";
        } else if (!/^[\+]?[1-9][\d]{0,15}$/.test(formData.phone.replace(/[\s\-\(\)]/g, ""))) {
            newErrors.phone = "Please enter a valid phone number";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async () => {
        if (!validateForm()) return;

        setIsSubmitting(true);

        try {
            if ((member.inviteStatus === 'pending' || member.inviteStatus === 'queried') && member.inviteId) {
                // Update pending or queried invite
                await updateInviteMutation.mutateAsync({
                    inviteId: member.inviteId,
                    name: formData.name,
                    email: formData.email,
                    phone: formData.phone,
                });
            } else {
                // Update accepted member
                await updateMemberMutation.mutateAsync({
                    memberId: member.id,
                    gymId,
                    name: formData.name,
                    email: formData.email,
                    phone: formData.phone,
                });
            }
        } catch (error) {
            // Error handled by mutation
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    const isInviteOrQuery = member.inviteStatus === 'pending' || member.inviteStatus === 'queried';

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
                    className="w-full max-w-md bg-gradient-to-br from-gray-900/95 to-gray-800/95 backdrop-blur-xl border border-gray-800/50 rounded-2xl shadow-2xl overflow-hidden"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between p-6 border-b border-gray-800/50">
                        <div>
                            <h2 className="text-xl font-bold text-white">
                                Edit {isInviteOrQuery ? (member.inviteStatus === 'queried' ? 'Query' : 'Invite') : 'Member'} Details
                            </h2>
                            <p className="text-gray-400 text-sm mt-1">
                                Update contact information
                            </p>
                        </div>
                        <button
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200"
                        >
                            <i className="ri-close-line text-xl"></i>
                        </button>
                    </div>

                    {/* Form */}
                    <div className="p-6 space-y-4">
                        <div>
                            <label className="block text-white font-medium mb-2 text-sm">
                                Full Name <span className="text-red-400">*</span>
                            </label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) =>
                                    setFormData((prev) => ({ ...prev, name: e.target.value }))
                                }
                                placeholder="Enter full name"
                                className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 ${errors.name ? "border-red-500" : "border-gray-700 focus:border-red-500"
                                    }`}
                            />
                            {errors.name && (
                                <p className="text-red-400 text-sm mt-1">{errors.name}</p>
                            )}
                        </div>

                        <div>
                            <label className="block text-white font-medium mb-2 text-sm">
                                Email Address <span className="text-red-400">*</span>
                            </label>
                            <input
                                type="email"
                                value={formData.email}
                                onChange={(e) =>
                                    setFormData((prev) => ({ ...prev, email: e.target.value }))
                                }
                                placeholder="email@example.com"
                                className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 ${errors.email ? "border-red-500" : "border-gray-700 focus:border-red-500"
                                    }`}
                            />
                            {errors.email && (
                                <p className="text-red-400 text-sm mt-1">{errors.email}</p>
                            )}
                        </div>

                        <div>
                            <label className="block text-white font-medium mb-2 text-sm">
                                Phone Number <span className="text-red-400">*</span>
                            </label>
                            <input
                                type="tel"
                                value={formData.phone}
                                onChange={(e) =>
                                    setFormData((prev) => ({ ...prev, phone: e.target.value }))
                                }
                                placeholder="+91 9876543210"
                                className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 ${errors.phone ? "border-red-500" : "border-gray-700 focus:border-red-500"
                                    }`}
                            />
                            {errors.phone && (
                                <p className="text-red-400 text-sm mt-1">{errors.phone}</p>
                            )}
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="flex items-center gap-3 p-6 border-t border-gray-800/50">
                        <button
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="flex-1 px-4 py-3 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 font-medium disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleSubmit}
                            disabled={isSubmitting}
                            className="flex-1 px-4 py-3 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-all duration-200 font-medium disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            {isSubmitting ? (
                                <>
                                    <i className="ri-loader-4-line animate-spin"></i>
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <i className="ri-save-line"></i>
                                    Save Changes
                                </>
                            )}
                        </button>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
