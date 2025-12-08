"use client";
import { api } from "@/trpc/provider";
import { useUser } from "@clerk/nextjs";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

interface QueryMemberModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
}

interface Gym {
    id: string;
    name: string;
    address: string;
}

interface FormData {
    name: string;
    email: string;
    phone: string;
    gymId: string;
}

interface ValidationErrors {
    name?: string;
    email?: string;
    phone?: string;
    gymId?: string;
}

export default function QueryMemberModal({
    isOpen,
    onClose,
    onSuccess,
}: QueryMemberModalProps) {
    const { user } = useUser();
    const [currentStep, setCurrentStep] = useState(0);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [errors, setErrors] = useState<ValidationErrors>({});
    const [adminProfileId, setAdminProfileId] = useState<string>("");
    const [formData, setFormData] = useState<FormData>({
        name: "",
        email: "",
        phone: "",
        gymId: "",
    });

    // Fetch user's gyms
    const { data: gymsData, isLoading: gymsLoading } =
        api.gym.my.getMyGyms.useQuery(undefined, { enabled: isOpen && !!user });

    // Get admin profile
    const { data: adminProfile } = api.user.getAdminProfile.useQuery(undefined, {
        enabled: isOpen && !!user,
    });

    // Create query member mutation
    const createQueryMutation = api.gym.memberInvites.createQueryMember.useMutation({
        onSuccess: () => {
            setIsSuccess(true);
            toast.success("Query member added successfully!");
            onSuccess?.();
        },
        onError: (error: any) => {
            toast.error(error.message || "Failed to add query member");
        },
    });

    const gyms: Gym[] = gymsData?.data || [];

    const steps = [
        { id: "contact", title: "Contact Details", icon: "ri-user-line" },
        { id: "assignment", title: "Gym Selection", icon: "ri-building-line" },
    ];

    useEffect(() => {
        if (isOpen) {
            setCurrentStep(0);
            setIsSuccess(false);
            setErrors({});
            setFormData({
                name: "",
                email: "",
                phone: "",
                gymId: "",
            });
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "unset";
        }

        return () => {
            document.body.style.overflow = "unset";
        };
    }, [isOpen]);

    // Set admin profile ID when available
    useEffect(() => {
        if (adminProfile?.data?.id) {
            setAdminProfileId(adminProfile.data.id);
        }
    }, [adminProfile]);

    // Auto-select gym if only one gym exists
    useEffect(() => {
        if (gyms.length === 1 && !formData.gymId) {
            setFormData((prev) => ({ ...prev, gymId: gyms[0]!.id }));
        }
    }, [gyms, formData.gymId]);

    const handleClose = useCallback(() => {
        if (!isSubmitting) {
            onClose();
        }
    }, [isSubmitting, onClose]);

    const validateStep = useCallback((step: number): boolean => {
        const newErrors: ValidationErrors = {};

        switch (step) {
            case 0: // Contact
                if (!formData.name.trim()) newErrors.name = "Name is required";
                if (!formData.email.trim()) {
                    newErrors.email = "Email is required";
                } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
                    newErrors.email = "Please enter a valid email";
                }
                if (!formData.phone.trim()) {
                    newErrors.phone = "Phone is required";
                } else if (
                    !/^[\+]?[1-9][\d]{0,15}$/.test(
                        formData.phone.replace(/[\s\-\(\)]/g, "")
                    )
                ) {
                    newErrors.phone = "Please enter a valid phone number";
                }
                break;
            case 1: // Assignment
                if (!formData.gymId) newErrors.gymId = "Please select a gym";
                break;
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }, [formData]);

    const handleNext = useCallback(() => {
        if (validateStep(currentStep)) {
            setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
        }
    }, [validateStep, currentStep, steps.length]);

    const handlePrevious = useCallback(() => {
        setCurrentStep((prev) => Math.max(prev - 1, 0));
    }, []);

    const handleSubmit = async () => {
        if (!validateStep(currentStep)) return;

        setIsSubmitting(true);

        try {
            await createQueryMutation.mutateAsync({
                gymId: formData.gymId,
                name: formData.name,
                email: formData.email,
                phone: formData.phone,
                invitedByAdminProfileId: adminProfileId,
            });
        } catch (error) {
            // Error handled by mutation
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-[9998] flex items-center justify-center p-2 sm:p-4"
                onClick={handleClose}
            >
                <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-4xl max-h-[95vh] bg-gradient-to-br from-gray-900/95 to-gray-800/95 backdrop-blur-xl border border-gray-800/50 rounded-xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col"
                >
                    {!isSuccess ? (
                        <div className="flex flex-col h-full overflow-y-auto">
                            {/* Header */}
                            <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-800/50 flex-shrink-0">
                                <div>
                                    <h2 className="text-xl sm:text-2xl font-bold text-white mb-1">
                                        Add Query Member
                                    </h2>
                                    <p className="text-gray-400 text-xs sm:text-sm">
                                        Track members who came for inquiry
                                    </p>
                                </div>
                                <motion.button
                                    whileHover={{ scale: 1.05, rotate: 90 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={handleClose}
                                    disabled={isSubmitting}
                                    className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200 disabled:opacity-50 flex-shrink-0"
                                >
                                    <i className="ri-close-line text-lg sm:text-xl"></i>
                                </motion.button>
                            </div>

                            {/* Progress Steps */}
                            <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-800/50 flex-shrink-0">
                                <div className="flex items-center justify-center overflow-x-auto pb-2">
                                    {steps.map((step, index) => (
                                        <div
                                            key={step.id}
                                            className="flex items-center flex-shrink-0"
                                        >
                                            <div
                                                className={`flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 transition-all duration-300 ${index <= currentStep
                                                    ? "bg-red-500 border-red-500 text-white"
                                                    : "border-gray-600 text-gray-500"
                                                    }`}
                                            >
                                                <i className={`${step.icon} text-sm sm:text-lg`}></i>
                                            </div>
                                            {index < steps.length - 1 && (
                                                <div
                                                    className={`w-8 sm:w-16 md:w-24 h-0.5 mx-1 sm:mx-2 transition-all duration-300 ${index < currentStep ? "bg-red-500" : "bg-gray-600"
                                                        }`}
                                                ></div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                <div className="mt-2 sm:mt-3 text-center">
                                    <h3 className="text-white font-semibold text-sm sm:text-base">
                                        {steps[currentStep]?.title}
                                    </h3>
                                </div>
                            </div>

                            {/* Form Content */}
                            <div className="flex-1 p-4 sm:p-6 overflow-y-auto min-h-0">
                                <AnimatePresence mode="wait">
                                    <motion.div
                                        key={currentStep}
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -20 }}
                                        transition={{ duration: 0.3 }}
                                        className="space-y-6"
                                    >
                                        {/* Step 0: Contact Details */}
                                        {currentStep === 0 && (
                                            <div className="space-y-6">
                                                <div>
                                                    <label className="block text-white font-medium mb-2">
                                                        Full Name <span className="text-red-400">*</span>
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={formData.name}
                                                        onChange={(e) =>
                                                            setFormData((prev) => ({
                                                                ...prev,
                                                                name: e.target.value,
                                                            }))
                                                        }
                                                        placeholder="Enter member's full name"
                                                        className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm ${errors.name
                                                            ? "border-red-500"
                                                            : "border-gray-700 focus:border-red-500"
                                                            }`}
                                                    />
                                                    {errors.name && (
                                                        <p className="text-red-400 text-sm mt-1">
                                                            {errors.name}
                                                        </p>
                                                    )}
                                                </div>

                                                <div>
                                                    <label className="block text-white font-medium mb-2">
                                                        Email Address{" "}
                                                        <span className="text-red-400">*</span>
                                                    </label>
                                                    <input
                                                        type="email"
                                                        value={formData.email}
                                                        onChange={(e) =>
                                                            setFormData((prev) => ({
                                                                ...prev,
                                                                email: e.target.value,
                                                            }))
                                                        }
                                                        placeholder="member@example.com"
                                                        className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm ${errors.email
                                                            ? "border-red-500"
                                                            : "border-gray-700 focus:border-red-500"
                                                            }`}
                                                    />
                                                    {errors.email && (
                                                        <p className="text-red-400 text-sm mt-1">
                                                            {errors.email}
                                                        </p>
                                                    )}
                                                </div>

                                                <div>
                                                    <label className="block text-white font-medium mb-2">
                                                        Phone Number{" "}
                                                        <span className="text-red-400">*</span>
                                                    </label>
                                                    <input
                                                        type="tel"
                                                        value={formData.phone}
                                                        onChange={(e) =>
                                                            setFormData((prev) => ({
                                                                ...prev,
                                                                phone: e.target.value,
                                                            }))
                                                        }
                                                        placeholder="+91 9876543210"
                                                        className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm ${errors.phone
                                                            ? "border-red-500"
                                                            : "border-gray-700 focus:border-red-500"
                                                            }`}
                                                    />
                                                    {errors.phone && (
                                                        <p className="text-red-400 text-sm mt-1">
                                                            {errors.phone}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {/* Step 1: Gym Selection */}
                                        {currentStep === 1 && (
                                            <div className="space-y-6">
                                                <div>
                                                    <label className="block text-white font-medium mb-2">
                                                        Select Gym <span className="text-red-400">*</span>
                                                    </label>
                                                    <select
                                                        value={formData.gymId}
                                                        onChange={(e) =>
                                                            setFormData((prev) => ({
                                                                ...prev,
                                                                gymId: e.target.value,
                                                            }))
                                                        }
                                                        className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm ${errors.gymId
                                                            ? "border-red-500"
                                                            : "border-gray-700 focus:border-red-500"
                                                            }`}
                                                    >
                                                        <option value="">Choose a gym location</option>
                                                        {gyms.map((gym) => (
                                                            <option key={gym.id} value={gym.id}>
                                                                {gym.name} - {gym.address}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    {errors.gymId && (
                                                        <p className="text-red-400 text-sm mt-1">
                                                            {errors.gymId}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                                                    <div className="flex items-start gap-3">
                                                        <i className="ri-information-line text-blue-400 mt-0.5"></i>
                                                        <div>
                                                            <p className="text-blue-400 font-medium">
                                                                What happens next?
                                                            </p>
                                                            <p className="text-gray-400 text-sm mt-1">
                                                                The member will receive a thank you message via WhatsApp and Email with:
                                                            </p>
                                                            <ul className="text-gray-400 text-sm mt-2 space-y-1 list-disc list-inside">
                                                                <li>Gym details and facilities</li>
                                                                <li>Available membership plans</li>
                                                                <li>Contact information</li>
                                                                <li>Invitation to join</li>
                                                            </ul>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </motion.div>
                                </AnimatePresence>
                            </div>

                            {/* Footer */}
                            <div className="flex flex-col sm:flex-row items-center justify-between p-4 sm:p-6 border-t border-gray-800/50 gap-3 sm:gap-0 flex-shrink-0">
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={handlePrevious}
                                    disabled={currentStep === 0 || isSubmitting}
                                    className="w-full sm:w-auto px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm order-2 sm:order-1"
                                >
                                    <i className="ri-arrow-left-line mr-2"></i>
                                    Previous
                                </motion.button>

                                <div className="flex gap-2 sm:gap-3 w-full sm:w-auto order-1 sm:order-2">
                                    <motion.button
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        onClick={handleClose}
                                        disabled={isSubmitting}
                                        className="flex-1 sm:flex-none px-3 sm:px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 disabled:opacity-50 text-sm"
                                    >
                                        Cancel
                                    </motion.button>

                                    {currentStep < steps.length - 1 ? (
                                        <motion.button
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                            onClick={handleNext}
                                            disabled={isSubmitting}
                                            className="flex-1 sm:flex-none px-3 sm:px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 disabled:opacity-50 text-sm"
                                        >
                                            Next
                                            <i className="ri-arrow-right-line ml-2"></i>
                                        </motion.button>
                                    ) : (
                                        <motion.button
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                            onClick={handleSubmit}
                                            disabled={isSubmitting}
                                            className="flex-1 sm:flex-none px-4 sm:px-6 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 disabled:opacity-50 text-sm"
                                        >
                                            {isSubmitting ? (
                                                <>
                                                    <i className="ri-loader-4-line animate-spin mr-2"></i>
                                                    Adding...
                                                </>
                                            ) : (
                                                <>
                                                    <i className="ri-user-add-line mr-2"></i>
                                                    Add Query Member
                                                </>
                                            )}
                                        </motion.button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : (
                        // Success State
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="p-8 text-center"
                        >
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                                className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6"
                            >
                                <i className="ri-check-line text-3xl text-green-400"></i>
                            </motion.div>
                            <h2 className="text-2xl font-bold text-white mb-2">
                                Query Member Added!
                            </h2>
                            <p className="text-gray-400 mb-8">
                                {formData.name} has been added to your query list. They will receive a thank you message with gym details.
                            </p>

                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={handleClose}
                                className="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200"
                            >
                                Done
                            </motion.button>
                        </motion.div>
                    )}
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
