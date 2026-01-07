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

interface ValidationWarnings {
  discount?: string;
}

export default function InviteMemberModal({
  isOpen,
  onClose,
  onSuccess,
}: InviteMemberModalProps) {
  const { user } = useUser();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [inviteLink, setInviteLink] = useState("");
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [warnings, setWarnings] = useState<ValidationWarnings>({});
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

  useEffect(() => {
    if (isOpen) {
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

      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }

    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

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

  const calculateFinalAmount = () => {
    if (!formData.applyDiscount || formData.discountAmount <= 0) {
      return formData.paymentAmount;
    }
    if (formData.discountType === "percentage") {
      const discountPercent = Math.min(formData.discountAmount, 100);
      return formData.paymentAmount * (1 - discountPercent / 100);
    } else {
      return Math.max(0, formData.paymentAmount - formData.discountAmount);
    }
  };

  const validateForm = useCallback((): boolean => {
    const newErrors: ValidationErrors = {};
    const newWarnings: ValidationWarnings = {};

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

    if (!formData.gymId) newErrors.gymId = "Please select a gym";
    if (!formData.planId) newErrors.planId = "Please select a plan";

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

    // Check for large discount warning (Requirement 15.2)
    if (formData.applyDiscount && formData.paymentAmount > 0) {
      const discountAmount = formData.discountType === "percentage"
        ? (formData.paymentAmount * formData.discountAmount) / 100
        : formData.discountAmount;

      const discountPercentage = (discountAmount / formData.paymentAmount) * 100;

      if (discountPercentage > 75) {
        newWarnings.discount = `⚠️ Large discount detected: ${discountPercentage.toFixed(1)}% of plan price. Please verify this is intentional.`;
      }
    }

    setErrors(newErrors);
    setWarnings(newWarnings);
    return Object.keys(newErrors).length === 0;
  }, [formData, existingMembers]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isOpen) return;
      if (event.key === "Escape") {
        handleClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleClose]);

  useEffect(() => {
    const selectedPlan = gymPlans.find((plan) => plan.id === formData.planId);
    if (selectedPlan) {
      setFormData((prev) => ({ ...prev, paymentAmount: selectedPlan.price }));
    }
  }, [formData.planId, gymPlans]);

  const handleSubmit = async () => {
    if (!validateForm()) return;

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
      };

      if (formData.collectPaymentNow) {
        inviteData.paymentDetails = {
          amount: formData.paymentAmount, // Send original plan price, not final amount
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
      }

      inviteData.subscriptionDetails = {
        startDate: new Date(formData.startDate),
      };

      await createInviteMutation.mutateAsync(inviteData);
    } catch (error) {
      // Error handled by mutation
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
          className="w-full max-w-5xl max-h-[95vh] bg-gradient-to-br from-gray-900/95 to-gray-800/95 backdrop-blur-xl border border-gray-800/50 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-labelledby="invite-member-title"
        >
          {!isSuccess ? (
            <>
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-800/50 flex-shrink-0">
                <div>
                  <h2
                    id="invite-member-title"
                    className="text-2xl font-bold text-white mb-1"
                  >
                    Invite New Member
                  </h2>
                  <p className="text-gray-400 text-sm">
                    Fill in the details to send an invitation
                  </p>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05, rotate: 90 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleClose}
                  disabled={isSubmitting}
                  className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200 disabled:opacity-50"
                >
                  <i className="ri-close-line text-xl"></i>
                </motion.button>
              </div>

              {/* Form Content */}
              <div className="flex-1 p-6 overflow-y-auto scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600">
                <div className="max-w-4xl mx-auto space-y-8">
                  {/* Contact Information Section */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center">
                        <i className="ri-user-line text-red-400 text-xl"></i>
                      </div>
                      <div>
                        <h3 className="text-white font-semibold text-lg">Contact Information</h3>
                        <p className="text-gray-400 text-sm">Member's personal details</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-white font-medium mb-2 text-sm">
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
                          className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 ${errors.name
                            ? "border-red-500"
                            : "border-gray-700 focus:border-red-500"
                            }`}
                        />
                        {errors.name && (
                          <p className="text-red-400 text-sm mt-1">{errors.name}</p>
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
                            setFormData((prev) => ({
                              ...prev,
                              phone: e.target.value,
                            }))
                          }
                          placeholder="+91 9876543210"
                          className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 ${errors.phone
                            ? "border-red-500"
                            : "border-gray-700 focus:border-red-500"
                            }`}
                        />
                        {errors.phone && (
                          <p className="text-red-400 text-sm mt-1">{errors.phone}</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-white font-medium mb-2 text-sm">
                        Email Address <span className="text-red-400">*</span>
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
                        className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 ${errors.email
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
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                      {errors.email && (
                        <p className="text-red-400 text-sm mt-1">{errors.email}</p>
                      )}
                    </div>
                  </div>

                  {/* Gym Assignment Section */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                        <i className="ri-building-line text-blue-400 text-xl"></i>
                      </div>
                      <div>
                        <h3 className="text-white font-semibold text-lg">Gym Assignment</h3>
                        <p className="text-gray-400 text-sm">Select gym location</p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-white font-medium mb-2 text-sm">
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
                        className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white focus:ring-2 focus:ring-red-500/20 transition-all duration-200 ${errors.gymId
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
                        <p className="text-red-400 text-sm mt-1">{errors.gymId}</p>
                      )}
                    </div>
                  </div>

                  {/* Membership Plan Section */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                        <i className="ri-vip-crown-line text-purple-400 text-xl"></i>
                      </div>
                      <div>
                        <h3 className="text-white font-semibold text-lg">Membership Plan</h3>
                        <p className="text-gray-400 text-sm">Choose plan and start date</p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-white font-medium mb-3 text-sm">
                        Choose Plan <span className="text-red-400">*</span>
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {gymPlans.map((plan) => (
                          <motion.button
                            key={plan.id}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            type="button"
                            onClick={() =>
                              setFormData((prev) => ({
                                ...prev,
                                planId: plan.id,
                              }))
                            }
                            className={`p-4 border rounded-lg text-left transition-all duration-200 ${formData.planId === plan.id
                              ? "border-red-500 bg-red-500/10 ring-2 ring-red-500/20"
                              : "border-gray-700 bg-gray-800/30 hover:border-gray-600"
                              }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="text-white font-semibold">{plan.name}</h4>
                              <i
                                className={`ri-checkbox-${formData.planId === plan.id ? "circle-fill" : "blank-circle-line"
                                  } text-red-400 text-xl`}
                              ></i>
                            </div>
                            <p className="text-red-400 font-bold text-lg mb-2">
                              ₹{plan.price.toLocaleString()}
                            </p>
                            <p className="text-gray-400 text-xs mb-2">
                              {plan.description || "No description"}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <i className="ri-time-line"></i>
                              <span>{plan.durationDays} days</span>
                            </div>
                          </motion.button>
                        ))}
                      </div>
                      {errors.planId && (
                        <p className="text-red-400 text-sm mt-2">{errors.planId}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-white font-medium mb-2 text-sm">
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
                        className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
                      />
                    </div>
                  </div>

                  {/* Payment Section */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                        <i className="ri-wallet-line text-green-400 text-xl"></i>
                      </div>
                      <div>
                        <h3 className="text-white font-semibold text-lg">Payment Details</h3>
                        <p className="text-gray-400 text-sm">Configure payment options</p>
                      </div>
                    </div>

                    {/* Collect Payment Toggle */}
                    <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg border border-gray-700">
                      <div>
                        <h4 className="text-white font-semibold">Collect Payment Now</h4>
                        <p className="text-gray-400 text-sm">
                          Process payment immediately or generate pay link
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            collectPaymentNow: !prev.collectPaymentNow,
                          }))
                        }
                        className={`relative w-12 h-6 rounded-full transition-all duration-200 ${formData.collectPaymentNow ? "bg-red-500" : "bg-gray-600"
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

                    {/* Discount Toggle */}
                    <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg border border-gray-700">
                      <div>
                        <h4 className="text-white font-semibold">Apply Discount</h4>
                        <p className="text-gray-400 text-sm">
                          Offer special pricing for this member
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            applyDiscount: !prev.applyDiscount,
                          }))
                        }
                        className={`relative w-12 h-6 rounded-full transition-all duration-200 ${formData.applyDiscount ? "bg-red-500" : "bg-gray-600"
                          }`}
                      >
                        <motion.div
                          animate={{ x: formData.applyDiscount ? 24 : 0 }}
                          className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow"
                        />
                      </button>
                    </div>

                    {/* Discount Fields */}
                    {formData.applyDiscount && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        className="space-y-4"
                      >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-white font-medium mb-2 text-sm">
                              Discount Type
                            </label>
                            <select
                              value={formData.discountType}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  discountType: e.target.value as "fixed" | "percentage",
                                }))
                              }
                              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
                            >
                              <option value="fixed">Fixed Amount (₹)</option>
                              <option value="percentage">Percentage (%)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-white font-medium mb-2 text-sm">
                              Discount{" "}
                              {formData.discountType === "percentage" ? "Percentage" : "Amount"}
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
                              placeholder={formData.discountType === "percentage" ? "10" : "500"}
                              min="0"
                              max={formData.discountType === "percentage" ? 100 : undefined}
                              className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 ${errors.discountAmount
                                ? "border-red-500"
                                : "border-gray-700 focus:border-red-500"
                                }`}
                            />
                            {errors.discountAmount && (
                              <p className="text-red-400 text-sm mt-1">{errors.discountAmount}</p>
                            )}
                          </div>
                        </div>

                        {/* Discount Summary */}
                        <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                          <div className="flex items-center gap-3 mb-3">
                            <i className="ri-discount-percent-line text-green-400"></i>
                            <h4 className="text-green-400 font-medium">Discount Summary</h4>
                          </div>

                          {/* Warning for large discounts (Requirement 15.2) */}
                          {warnings.discount && (
                            <div className="mb-3 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                              <p className="text-yellow-400 text-sm flex items-start gap-2">
                                <i className="ri-alert-line mt-0.5"></i>
                                <span>{warnings.discount}</span>
                              </p>
                            </div>
                          )}

                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-400">Original Price:</span>
                              <span className="text-white font-semibold">
                                ₹{formData.paymentAmount.toLocaleString()}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400">Discount:</span>
                              <span className="text-red-400 font-medium">
                                -
                                {formData.discountType === "percentage"
                                  ? `${formData.discountAmount}% (₹${(
                                    (formData.paymentAmount * formData.discountAmount) / 100
                                  ).toLocaleString()})`
                                  : `₹${formData.discountAmount.toLocaleString()}`}
                              </span>
                            </div>
                            <div className="border-t border-green-500/20 pt-2 mt-2">
                              <div className="flex justify-between items-center">
                                <span className="text-green-400 font-medium">Final Amount:</span>
                                <span className="text-green-400 font-bold text-xl">
                                  ₹{calculateFinalAmount().toLocaleString()}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* Payment Method Fields */}
                    {formData.collectPaymentNow && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        className="space-y-4"
                      >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-white font-medium mb-2 text-sm">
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
                              className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white focus:ring-2 focus:ring-red-500/20 transition-all duration-200 ${errors.paymentAmount
                                ? "border-red-500"
                                : "border-gray-700 focus:border-red-500"
                                }`}
                            />
                            {errors.paymentAmount && (
                              <p className="text-red-400 text-sm mt-1">{errors.paymentAmount}</p>
                            )}
                            {formData.applyDiscount && (
                              <p className="text-green-400 text-xs mt-1">
                                Final charge: ₹{calculateFinalAmount().toLocaleString()}
                              </p>
                            )}
                          </div>
                          <div>
                            <label className="block text-white font-medium mb-2 text-sm">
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
                              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
                            >
                              <option value="INR">INR (₹)</option>
                              <option value="USD">USD ($)</option>
                              <option value="EUR">EUR (€)</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-white font-medium mb-2 text-sm">
                            Payment Method
                          </label>
                          <select
                            value={formData.paymentType}
                            onChange={(e) =>
                              setFormData((prev) => ({
                                ...prev,
                                paymentType: e.target.value as FormData["paymentType"],
                              }))
                            }
                            className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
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
                      </motion.div>
                    )}

                    {/* Payment Link Info */}
                    {!formData.collectPaymentNow && (
                      <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                        <div className="flex items-center gap-3">
                          <i className="ri-information-line text-blue-400"></i>
                          <div>
                            <p className="text-blue-400 font-medium">Payment Link Generation</p>
                            <p className="text-gray-400 text-sm">
                              A secure payment link will be generated and sent to the member.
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
                </div>
              </div>


              {/* Footer */}
              <div className="flex items-center justify-between p-6 border-t border-gray-800/50 flex-shrink-0">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  type="button"
                  onClick={handleClose}
                  disabled={isSubmitting}
                  className="px-6 py-3 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 disabled:opacity-50"
                >
                  Cancel
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="px-8 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 disabled:opacity-50 font-semibold"
                >
                  {isSubmitting ? (
                    <>
                      <i className="ri-loader-4-line animate-spin mr-2"></i>
                      Sending Invitation...
                    </>
                  ) : (
                    <>
                      <i className="ri-send-plane-line mr-2"></i>
                      Send Invitation
                    </>
                  )}
                </motion.button>
              </div>
            </>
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
                {formData.name} will receive an email invitation at {formData.email}
              </p>

              <div className="max-w-md mx-auto space-y-4">
                <div className="p-4 bg-gray-800/50 rounded-lg">
                  <label className="block text-white font-medium mb-2">Invitation Link</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={inviteLink}
                      readOnly
                      className="flex-1 px-4 py-2 bg-gray-900/50 border border-gray-700 rounded text-gray-300 text-sm"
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
