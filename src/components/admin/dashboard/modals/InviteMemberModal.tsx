"use client";
import { api } from "@/trpc/provider";
import { useUser } from "@clerk/nextjs";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

interface InviteMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

interface Gym {
  id: string;
  name: string;
  address: string;
}

interface GymPlan {
  id: string;
  name: string;
  price: number;
  durationDays: number;
  description?: string;
  benefits?: string[];
}

interface FormData {
  name: string;
  email: string;
  phone: string;
  gymId: string;
  planId: string;
  startDate: string;
  collectPaymentNow: boolean;
  paymentAmount: number;
  paymentType: 'CASH' | 'CARD' | 'UPI' | 'BANK_TRANSFER' | 'CHEQUE' | 'ONLINE' | 'OTHER';
  currency: string;
  applyDiscount: boolean;
  discountAmount: number;
  discountType: "fixed" | "percentage";
}

interface ValidationErrors {
  name?: string;
  email?: string;
  phone?: string;
  gymId?: string;
  planId?: string;
  paymentAmount?: string;
  discountAmount?: string;
}

export default function InviteMemberModal({
  isOpen,
  onClose,
  onSuccess,
}: InviteMemberModalProps) {
  const { user } = useUser();
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [inviteLink, setInviteLink] = useState("");
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [adminProfileId, setAdminProfileId] = useState<string>("");
  const [formData, setFormData] = useState<FormData>({
    name: "",
    email: "",
    phone: "",
    gymId: "",
    planId: "",
    startDate: new Date().toISOString().split("T")[0] || "",
    collectPaymentNow: false,
    paymentAmount: 0,
    paymentType: "ONLINE",
    currency: "INR",
    applyDiscount: false,
    discountAmount: 0,
    discountType: "fixed",
  });

  // Fetch user's gyms
  const { data: gymsData, isLoading: gymsLoading } =
    api.gym.my.getMyGyms.useQuery(undefined, { enabled: isOpen && !!user });

  // Fetch gym plans for selected gym
  const { data: plansData, isLoading: plansLoading } =
    api.gym.plans.getAll.useQuery(formData.gymId, {
      enabled: !!formData.gymId,
    });

  // Check if email already exists in gym
  const { data: existingMembers } = api.gym.members.getMembers.useQuery(
    {
      gymId: formData.gymId,
      search: formData.email.trim(),
      limit: 1
    },
    {
      enabled: !!formData.gymId && !!formData.email.trim() && formData.email.includes('@'),
      refetchOnWindowFocus: false,
    }
  );

  // Get admin profile
  const { data: adminProfile } = api.user.getAdminProfile.useQuery(undefined, {
    enabled: isOpen && !!user,
  });

  // Create member invite mutation
  const createInviteMutation = api.gym.memberInvites.createInvite.useMutation({
    onSuccess: (data: any) => {
      setIsSuccess(true);
      setInviteLink(
        `${window.location.origin}/invitations/accept/${data.data.id}`
      );
      toast.success("Member invitation sent successfully!");
      onSuccess?.();
    },
    onError: (error: any) => {
      const errorMessage = error.message || "Failed to send invitation";

      if (errorMessage.includes("already has access to the gym")) {
        toast.error("This user is already a member of this gym", {
          description: "Check the member list or try a different email address.",
          duration: 5000,
        });
      } else {
        toast.error(errorMessage);
      }

    },
  });

  const gyms: Gym[] = gymsData?.data || [];
  const gymPlans: GymPlan[] = plansData?.plans || [];

  const steps = [
    { id: "contact", title: "Contact Details", icon: "ri-user-line" },
    { id: "assignment", title: "Assignment", icon: "ri-building-line" },
    { id: "plan", title: "Plan Selection", icon: "ri-vip-crown-line" },
    { id: "payment", title: "Payment", icon: "ri-wallet-line" },
    { id: "review", title: "Review & Send", icon: "ri-send-plane-line" },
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
        planId: "",
        startDate: new Date().toISOString().split("T")[0] || "",
        collectPaymentNow: false,
        paymentAmount: 0,
        paymentType: "ONLINE",
        currency: "INR",
        applyDiscount: false,
        discountAmount: 0,
        discountType: "fixed",
      });

      // Prevent body scroll when modal is open
      document.body.style.overflow = "hidden";
    } else {
      // Restore body scroll when modal is closed
      document.body.style.overflow = "unset";
    }

    // Cleanup function to restore scroll on unmount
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

  const handleClose = useCallback(() => {
    if (!isSubmitting) {
      onClose();
    }
  }, [isSubmitting, onClose]);

  // Calculate final amount after discount
  const calculateFinalAmount = () => {
    if (!formData.applyDiscount || formData.discountAmount <= 0) {
      return formData.paymentAmount;
    }
    if (formData.discountType === "percentage") {
      const discountPercent = Math.min(formData.discountAmount, 100); // Cap at 100%
      return formData.paymentAmount * (1 - discountPercent / 100);
    } else {
      return Math.max(0, formData.paymentAmount - formData.discountAmount);
    }
  };

  const validateStep = useCallback((step: number): boolean => {
    const newErrors: ValidationErrors = {};

    switch (step) {
      case 0: // Contact
        if (!formData.name.trim()) newErrors.name = "Name is required";
        if (!formData.email.trim()) {
          newErrors.email = "Email is required";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
          newErrors.email = "Please enter a valid email";
        } else if (existingMembers?.data?.members && existingMembers.data.members.length > 0) {
          newErrors.email = "This email is already associated with a member in this gym";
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
      case 2: // Plan
        if (!formData.planId) newErrors.planId = "Please select a plan";
        break;
      case 3: // Payment
        if (formData.collectPaymentNow && formData.paymentAmount <= 0) {
          newErrors.paymentAmount = "Payment amount must be greater than 0";
        }
        if (formData.applyDiscount && formData.discountAmount <= 0) {
          newErrors.discountAmount = "Discount amount must be greater than 0";
        }
        if (
          formData.applyDiscount &&
          formData.discountType === "percentage" &&
          formData.discountAmount > 100
        ) {
          newErrors.discountAmount = "Percentage discount cannot exceed 100%";
        }
        if (
          formData.applyDiscount &&
          formData.discountType === "fixed" &&
          formData.discountAmount >= formData.paymentAmount
        ) {
          newErrors.discountAmount =
            "Fixed discount cannot be greater than or equal to the plan price";
        }
        break;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData, existingMembers]);

  const handleNext = useCallback(() => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
    }
  }, [validateStep, currentStep, steps.length]);

  const handlePrevious = useCallback(() => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  }, []);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isOpen) return;

      if (event.key === "Escape") {
        handleClose();
      } else if (event.key === "ArrowRight" && currentStep < steps.length - 1) {
        if (validateStep(currentStep)) {
          handleNext();
        }
      } else if (event.key === "ArrowLeft" && currentStep > 0) {
        handlePrevious();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, currentStep, steps.length, handleClose, validateStep, handleNext, handlePrevious]);

  useEffect(() => {
    const selectedPlan = gymPlans.find((plan) => plan.id === formData.planId);
    if (selectedPlan) {
      setFormData((prev) => ({ ...prev, paymentAmount: selectedPlan.price }));
    }
  }, [formData.planId, gymPlans]);

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;

    setIsSubmitting(true);

    try {
      const inviteData: any = {
        gymId: formData.gymId,
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        role: "MEMBER",
        planId: formData.planId,
        invitedByAdminProfileId: adminProfileId,
        currency: formData.currency,
        discount: formData.applyDiscount ? {
          type: formData.discountType === "percentage" ? "PERCENTAGE" : "FIXED_AMOUNT",
          value: formData.discountAmount,
          reason: "Pre-invite discount"
        } : undefined
        // ...other invite data
      };

      // Always add paymentDetails, even if not collecting payment now
      if (formData.collectPaymentNow) {
        const finalAmount = calculateFinalAmount();
        inviteData.paymentDetails = {
          amount: finalAmount,
          currency: formData.currency,
          paymentType: formData.paymentType,
          transactionId: `temp_${Date.now()}`,
          paymentDate: new Date(),
          discount: formData.applyDiscount ? {
            type: formData.discountType === "percentage" ? "PERCENTAGE" : "FIXED_AMOUNT",
            value: formData.discountAmount,
            reason: "Pre-invite discount"
          } : undefined,
          metadata: {
            originalAmount: formData.paymentAmount,
            discountApplied: formData.applyDiscount,
            discountAmount: formData.discountAmount,
            discountType: formData.discountType,
          },
        };
      } else {
        // Dummy paymentDetails for backend validation
        inviteData.paymentDetails = {
          amount: formData.paymentAmount > 0 ? formData.paymentAmount : 0,
          currency: formData.currency || "INR",
          paymentType: formData.paymentType || "ONLINE",
          transactionId: `temp_${Date.now()}`,
          paymentDate: new Date(),
          metadata: {},
        };
      }

      // Add subscription details
      inviteData.subscriptionDetails = {
        startDate: new Date(formData.startDate),
      };

      console.log("📤 Sending inviteData to backend:", JSON.stringify(inviteData, null, 2));
      await createInviteMutation.mutateAsync(inviteData);
    } catch (error) {

    } finally {
      setIsSubmitting(false);
    }
  };

  const copyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      toast.success("Invite link copied to clipboard!");
    } catch (error) {
      toast.error("Failed to copy link");
    }
  };

  const resendInvite = () => {
    // TODO: Implement resend functionality
    toast.info("Resend functionality will be implemented soon");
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
          className="w-full max-w-7xl max-h-[95vh] bg-gradient-to-br from-gray-900/95 to-gray-800/95 backdrop-blur-xl border border-gray-800/50 rounded-xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-labelledby="invite-member-title"
          aria-describedby="invite-member-description"
        >
          {!isSuccess ? (
            <div className="flex flex-col lg:flex-row h-full overflow-y-auto">
              {/* Left Panel - Form */}
              <div className="flex-1 flex flex-col min-h-0">
                {/* Header */}
                <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-800/50 flex-shrink-0">
                  <div>
                    <h2
                      id="invite-member-title"
                      className="text-xl sm:text-2xl font-bold text-white mb-1"
                    >
                      Invite New Member
                    </h2>
                    <p
                      id="invite-member-description"
                      className="text-gray-400 text-xs sm:text-sm"
                    >
                      Send invitation to join your gym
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
                  <div className="flex items-center justify-between overflow-x-auto pb-2">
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
                            className={`w-4 sm:w-8 md:w-16 h-0.5 mx-1 sm:mx-2 transition-all duration-300 ${index < currentStep ? "bg-red-500" : "bg-gray-600"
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
                <div className="flex-1 p-4 sm:p-6 overflow-y-auto min-h-0 scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600">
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
                                : existingMembers?.data?.members && existingMembers.data.members.length > 0
                                  ? "border-yellow-500"
                                  : "border-gray-700 focus:border-red-500"
                                }`}
                            />
                            {existingMembers?.data?.members && existingMembers.data.members.length > 0 && (
                              <div className="mt-2 p-3 bg-yellow-900/20 border border-yellow-600/30 rounded-lg">
                                <div className="flex items-start gap-2">
                                  <i className="ri-alert-line text-yellow-400 mt-0.5"></i>
                                  <div className="flex-1">
                                    <p className="text-yellow-400 text-sm font-medium">
                                      User Already Exists
                                    </p>
                                    <p className="text-yellow-300 text-xs mt-1">
                                      This email is already associated with a member in this gym.
                                      Check the member list or use a different email address.
                                    </p>
                                  </div>
                                </div>
                              </div>
                            )}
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

                      {/* Step 1: Assignment */}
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
                              className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm pr-8 ${errors.gymId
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

                          <div>
                            <label className="block text-white font-medium mb-2">
                              Member Role
                            </label>
                            <div className="px-4 py-3 bg-gray-800/30 border border-gray-700 rounded-lg">
                              <div className="flex items-center gap-3">
                                <i className="ri-user-line text-red-400"></i>
                                <span className="text-white">MEMBER</span>
                                <span className="text-gray-400 text-sm">
                                  (Standard gym access)
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Step 2: Plan Selection */}
                      {currentStep === 2 && (
                        <div className="space-y-6">
                          <div>
                            <label className="block text-white font-medium mb-4">
                              Choose Membership Plan{" "}
                              <span className="text-red-400">*</span>
                            </label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                              {gymPlans.map((plan) => (
                                <motion.button
                                  key={plan.id}
                                  whileHover={{ scale: 1.02 }}
                                  whileTap={{ scale: 0.98 }}
                                  onClick={() =>
                                    setFormData((prev) => ({
                                      ...prev,
                                      planId: plan.id,
                                    }))
                                  }
                                  className={`p-3 sm:p-4 border rounded-lg text-left transition-all duration-200 ${formData.planId === plan.id
                                    ? "border-red-500 bg-red-500/10"
                                    : "border-gray-700 bg-gray-800/30 hover:border-gray-600"
                                    }`}
                                >
                                  <div className="flex items-center justify-between mb-2">
                                    <h3 className="text-white font-semibold text-sm sm:text-base">
                                      {plan.name}
                                    </h3>
                                    <span className="text-red-400 font-bold text-sm sm:text-base">
                                      ₹{plan.price.toLocaleString()}
                                    </span>
                                  </div>
                                  <p className="text-gray-400 text-xs sm:text-sm">
                                    {plan.description ||
                                      "No description available"}
                                  </p>
                                  {plan.benefits && plan.benefits.length > 0 && (
                                    <div className="mt-1">
                                      <p className="text-gray-500 text-xs">Benefits:</p>
                                      <ul className="text-gray-400 text-xs list-disc list-inside">
                                        {plan.benefits.map((benefit, index) => (
                                          <li key={index}>{benefit}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                  <div className="mt-2 flex items-center gap-2">
                                    <i
                                      className={`ri-checkbox-${formData.planId === plan.id
                                        ? "fill"
                                        : "blank-circle-line"
                                        } text-red-400`}
                                    ></i>
                                    <span className="text-xs text-gray-500 capitalize">
                                      {plan.durationDays} days
                                    </span>
                                  </div>
                                </motion.button>
                              ))}
                            </div>
                            {errors.planId && (
                              <p className="text-red-400 text-sm mt-2">
                                {errors.planId}
                              </p>
                            )}
                          </div>

                          <div>
                            <label className="block text-white font-medium mb-2">
                              Start Date
                            </label>
                            <input
                              type="date"
                              value={formData.startDate}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  startDate: e.target.value,
                                }))
                              }
                              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm"
                            />
                          </div>
                        </div>
                      )}

                      {/* Step 3: Payment */}
                      {currentStep === 3 && (
                        <div className="space-y-6">
                          <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
                            <div>
                              <h3 className="text-white font-semibold">
                                Collect Payment Now
                              </h3>
                              <p className="text-gray-400 text-sm">
                                Process payment immediately or generate pay link
                              </p>
                            </div>
                            <button
                              onClick={() =>
                                setFormData((prev) => ({
                                  ...prev,
                                  collectPaymentNow: !prev.collectPaymentNow,
                                }))
                              }
                              className={`relative w-12 h-6 rounded-full transition-all duration-200 ${formData.collectPaymentNow
                                ? "bg-red-500"
                                : "bg-gray-600"
                                }`}
                            >
                              <motion.div
                                animate={{
                                  x: formData.collectPaymentNow ? 24 : 0,
                                }}
                                className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow"
                              />
                            </button>
                          </div>

                          {/* Discount Option */}
                          <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
                            <div>
                              <h3 className="text-white font-semibold">
                                Apply Discount
                              </h3>
                              <p className="text-gray-400 text-sm">
                                Offer special pricing for this member
                              </p>
                            </div>
                            <button
                              onClick={() =>
                                setFormData((prev) => ({
                                  ...prev,
                                  applyDiscount: !prev.applyDiscount,
                                }))
                              }
                              className={`relative w-12 h-6 rounded-full transition-all duration-200 ${formData.applyDiscount
                                ? "bg-red-500"
                                : "bg-gray-600"
                                }`}
                            >
                              <motion.div
                                animate={{ x: formData.applyDiscount ? 24 : 0 }}
                                className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow"
                              />
                            </button>
                          </div>

                          {formData.applyDiscount && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              className="space-y-4"
                            >
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-white font-medium mb-2">
                                    Discount Type
                                  </label>
                                  <select
                                    value={formData.discountType}
                                    onChange={(e) =>
                                      setFormData((prev) => ({
                                        ...prev,
                                        discountType: e.target.value as
                                          | "fixed"
                                          | "percentage",
                                      }))
                                    }
                                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm pr-8"
                                  >
                                    <option value="fixed">
                                      Fixed Amount (₹)
                                    </option>
                                    <option value="percentage">
                                      Percentage (%)
                                    </option>
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-white font-medium mb-2">
                                    Discount{" "}
                                    {formData.discountType === "percentage"
                                      ? "Percentage"
                                      : "Amount"}
                                  </label>
                                  <input
                                    type="number"
                                    value={formData.discountAmount || ""}
                                    onChange={(e) =>
                                      setFormData((prev) => ({
                                        ...prev,
                                        discountAmount: Number(e.target.value),
                                      }))
                                    }
                                    placeholder={
                                      formData.discountType === "percentage"
                                        ? "10"
                                        : "500"
                                    }
                                    min="0"
                                    max={
                                      formData.discountType === "percentage"
                                        ? 100
                                        : undefined
                                    }
                                    className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm ${errors.discountAmount
                                      ? "border-red-500"
                                      : "border-gray-700 focus:border-red-500"
                                      }`}
                                  />
                                  {errors.discountAmount && (
                                    <p className="text-red-400 text-sm mt-1">
                                      {errors.discountAmount}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {/* Discount Summary */}
                              <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                                <div className="flex items-center gap-3 mb-3">
                                  <i className="ri-discount-percent-line text-green-400"></i>
                                  <h4 className="text-green-400 font-medium">
                                    Discount Summary
                                  </h4>
                                </div>
                                <div className="space-y-2 text-sm">
                                  <div className="flex justify-between">
                                    <span className="text-gray-400">
                                      Original Price:
                                    </span>
                                    <span className="text-white">
                                      ₹{formData.paymentAmount.toLocaleString()}
                                    </span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-gray-400">
                                      Discount:
                                    </span>
                                    <span className="text-red-400">
                                      -
                                      {formData.discountType === "percentage"
                                        ? `${formData.discountAmount}% (₹${(
                                          (formData.paymentAmount *
                                            formData.discountAmount) /
                                          100
                                        ).toLocaleString()})`
                                        : `₹${formData.discountAmount.toLocaleString()}`}
                                    </span>
                                  </div>
                                  <div className="border-t border-green-500/20 pt-2">
                                    <div className="flex justify-between">
                                      <span className="text-green-400 font-medium">
                                        Final Amount:
                                      </span>
                                      <span className="text-green-400 font-bold text-lg">
                                        ₹
                                        {calculateFinalAmount().toLocaleString()}
                                      </span>
                                    </div>
                                  </div>
                                  {formData.discountAmount > 0 && (
                                    <p className="text-gray-400 text-xs mt-2">
                                      Member saves ₹
                                      {(
                                        formData.paymentAmount -
                                        calculateFinalAmount()
                                      ).toLocaleString()}{" "}
                                      with this discount
                                    </p>
                                  )}
                                </div>
                              </div>
                            </motion.div>
                          )}

                          {formData.collectPaymentNow && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              className="space-y-4"
                            >
                              <div className="space-y-4">
                                {/* Amount and Currency Row */}
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-white font-medium mb-2">
                                      Amount
                                    </label>
                                    <input
                                      type="number"
                                      value={formData.paymentAmount}
                                      onChange={(e) =>
                                        setFormData((prev) => ({
                                          ...prev,
                                          paymentAmount: Number(e.target.value),
                                        }))
                                      }
                                      className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm ${errors.paymentAmount
                                        ? "border-red-500"
                                        : "border-gray-700 focus:border-red-500"
                                        }`}
                                    />
                                    {errors.paymentAmount && (
                                      <p className="text-red-400 text-sm mt-1">
                                        {errors.paymentAmount}
                                      </p>
                                    )}
                                    {formData.applyDiscount && (
                                      <p className="text-green-400 text-xs mt-1">
                                        Final charge: ₹
                                        {calculateFinalAmount().toLocaleString()}
                                      </p>
                                    )}
                                  </div>
                                  <div>
                                    <label className="block text-white font-medium mb-2">
                                      Currency
                                    </label>
                                    <select
                                      value={formData.currency}
                                      onChange={(e) =>
                                        setFormData((prev) => ({
                                          ...prev,
                                          currency: e.target.value,
                                        }))
                                      }
                                      className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm pr-8"
                                    >
                                      <option value="INR">INR (₹)</option>
                                      <option value="USD">USD ($)</option>
                                      <option value="EUR">EUR (€)</option>
                                    </select>
                                  </div>
                                </div>

                                {/* Payment Method Row */}
                                <div>
                                  <label className="block text-white font-medium mb-2">
                                    Payment Method
                                  </label>
                                  <select
                                    value={formData.paymentType}
                                    onChange={(e) =>
                                      setFormData((prev) => ({
                                        ...prev,
                                        paymentType: e.target.value as FormData['paymentType'],
                                      }))
                                    }
                                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm"
                                  >
                                    <option value="CASH">💵 Cash</option>
                                    <option value="CARD">💳 Card</option>
                                    <option value="UPI">📱 UPI</option>
                                    <option value="BANK_TRANSFER">🏦 Bank Transfer</option>
                                    <option value="CHEQUE">📄 Cheque</option>
                                    <option value="ONLINE">🌐 Online Payment</option>
                                    <option value="OTHER">🔄 Other</option>
                                  </select>
                                </div>
                              </div>
                            </motion.div>
                          )}

                          {!formData.collectPaymentNow && (
                            <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                              <div className="flex items-center gap-3">
                                <i className="ri-information-line text-blue-400"></i>
                                <div>
                                  <p className="text-blue-400 font-medium">
                                    Payment Link Generation
                                  </p>
                                  <p className="text-gray-400 text-sm">
                                    A secure payment link will be generated and
                                    sent to the member after they accept the
                                    invitation.
                                    {formData.applyDiscount && (
                                      <span className="block mt-1 text-green-400">
                                        Discount will be applied: Final amount ₹
                                        {calculateFinalAmount().toLocaleString()}
                                      </span>
                                    )}
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Step 4: Review & Send */}
                      {currentStep === 4 && (
                        <div className="space-y-6">
                          <div className="bg-gray-800/30 rounded-lg p-6">
                            <h3 className="text-white font-bold mb-4">
                              Invitation Summary
                            </h3>
                            <div className="space-y-3">
                              <div className="flex justify-between">
                                <span className="text-gray-400">
                                  Member Name:
                                </span>
                                <span className="text-white">
                                  {formData.name}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Email:</span>
                                <span className="text-white">
                                  {formData.email}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Phone:</span>
                                <span className="text-white">
                                  {formData.phone}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Gym:</span>
                                <span className="text-white">
                                  {
                                    gyms.find((g) => g.id === formData.gymId)
                                      ?.name
                                  }
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Plan:</span>
                                <span className="text-white">
                                  {
                                    gymPlans.find(
                                      (p) => p.id === formData.planId
                                    )?.name
                                  }
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">
                                  Start Date:
                                </span>
                                <span className="text-white">
                                  {new Date(
                                    formData.startDate
                                  ).toLocaleDateString()}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Payment:</span>
                                <span className="text-white">
                                  {formData.collectPaymentNow
                                    ? formData.applyDiscount
                                      ? `Collect ₹${calculateFinalAmount().toLocaleString()} now (${formData.discountType === "percentage"
                                        ? `${formData.discountAmount}% discount`
                                        : `₹${formData.discountAmount} discount`
                                      })`
                                      : `Collect ₹${formData.paymentAmount.toLocaleString()} now`
                                    : formData.applyDiscount
                                      ? `Generate payment link (₹${calculateFinalAmount().toLocaleString()} with discount)`
                                      : "Generate payment link"}
                                </span>
                              </div>
                              {formData.collectPaymentNow && (
                                <div className="flex justify-between">
                                  <span className="text-gray-400">Method:</span>
                                  <span className="text-white">
                                    {formData.paymentType === 'CASH' ? '💵 Cash' :
                                      formData.paymentType === 'CARD' ? '💳 Card' :
                                        formData.paymentType === 'UPI' ? '📱 UPI' :
                                          formData.paymentType === 'BANK_TRANSFER' ? '🏦 Bank Transfer' :
                                            formData.paymentType === 'CHEQUE' ? '📄 Cheque' :
                                              formData.paymentType === 'ONLINE' ? '🌐 Online Payment' :
                                                '🔄 Other'}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                            <div className="flex items-start gap-3">
                              <i className="ri-mail-send-line text-green-400 mt-0.5"></i>
                              <div>
                                <p className="text-green-400 font-medium">
                                  Ready to Send
                                </p>
                                <p className="text-gray-400 text-sm">
                                  The member will receive an email invitation to
                                  join your gym. They can complete their profile
                                  after accepting.
                                </p>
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
                            Sending...
                          </>
                        ) : (
                          <>
                            <i className="ri-send-plane-line mr-2"></i>
                            Send Invite
                          </>
                        )}
                      </motion.button>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Panel - Tips */}
              <div className="hidden lg:block w-80 bg-gray-800/30 border-l border-gray-800/50 p-6 overflow-y-auto scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600">
                <h3 className="text-white font-bold mb-4 flex items-center gap-2">
                  <i className="ri-lightbulb-line text-yellow-400"></i>
                  What happens next?
                </h3>
                <div className="space-y-4 text-sm">
                  <div className="p-3 bg-gray-800/50 rounded-lg">
                    <h4 className="text-white font-medium mb-2">
                      After invitation acceptance:
                    </h4>
                    <ul className="text-gray-400 space-y-1">
                      <li>• Member completes full profile</li>
                      <li>• Sets personal fitness goals</li>
                      <li>• Adds emergency contacts</li>
                      <li>• Medical information & allergies</li>
                      <li>• Notification preferences</li>
                    </ul>
                  </div>
                  {/* Additional tip sections... */}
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
                Invitation Sent Successfully!
              </h2>
              <p className="text-gray-400 mb-8">
                {formData.name} will receive an email invitation at{" "}
                {formData.email}
              </p>

              <div className="max-w-md mx-auto space-y-4">
                <div className="p-4 bg-gray-800/50 rounded-lg">
                  <label className="block text-white font-medium mb-2">
                    Invitation Link
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={inviteLink}
                      readOnly
                      className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm"
                    />
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={copyInviteLink}
                      className="px-3 py-2 bg-red-500 hover:bg-red-600 text-white rounded transition-colors duration-200 whitespace-nowrap"
                    >
                      <i className="ri-clipboard-line"></i>
                    </motion.button>
                  </div>
                </div>

                <div className="flex gap-3">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={resendInvite}
                    className="flex-1 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 whitespace-nowrap"
                  >
                    <i className="ri-mail-send-line mr-2"></i>
                    Resend Email
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleClose}
                    className="flex-1 px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 whitespace-nowrap"
                  >
                    <i className="ri-check-line mr-2"></i>
                    Done
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
