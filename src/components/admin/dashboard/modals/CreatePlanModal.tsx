"use client";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "@/trpc/provider";
import { toast } from "sonner";

interface Gym {
  id: string;
  name: string;
  slug: string;
  address: string;
  status: string;
}

interface CreatePlanModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface FormData {
  gymId: string;
  name: string;
  durationDays: number;
  price: number;
  currency: string;
  description: string;
  benefits: string[];
  refundPolicy: string;
}

export default function CreatePlanModal({
  isOpen,
  onClose,
}: CreatePlanModalProps) {
  const [currentSection, setCurrentSection] = useState(0);
  const [isSuccess, setIsSuccess] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    gymId: "",
    name: "",
    durationDays: 30,
    price: 0,
    currency: "INR",
    description: "",
    benefits: ["Access to all gym equipment", "Free Wi-Fi", "Locker facility"],
    refundPolicy: "Full refund within 7 days of purchase",
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  // Fetch user's gyms
  const { data: gymsData, isLoading: gymsLoading } =
    api.gym.my.getMyGyms.useQuery(undefined, {
      enabled: isOpen,
    });
  const gyms: Gym[] = gymsData?.data ?? [];

  // Create plan mutation
  const createPlanMutation = api.gym.gymPlan.createPlan.useMutation({
    onSuccess: (data) => {
      setIsSuccess(true);
      toast.success("Plan created successfully!");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create plan");
      setErrors({ submit: error.message || "Failed to create plan" });
    },
  });

  const sections = [
    { id: "basics", title: "Plan Basics", icon: "ri-settings-3-line" },
    {
      id: "description",
      title: "Description & Benefits",
      icon: "ri-file-text-line",
    },
    { id: "preview", title: "Preview & Calculations", icon: "ri-eye-line" },
    { id: "review", title: "Review & Create", icon: "ri-check-double-line" },
  ];

  useEffect(() => {
    if (isOpen) {
      setCurrentSection(0);
      setIsSuccess(false);
      setFormData({
        gymId: "",
        name: "",
        durationDays: 30,
        price: 0,
        currency: "INR",
        description: "",
        benefits: [
          "Access to all gym equipment",
          "Free Wi-Fi",
          "Locker facility",
        ],
        refundPolicy: "Full refund within 7 days of purchase",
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

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isOpen) return;

      if (event.key === "Escape") {
        handleClose();
      } else if (
        event.key === "ArrowRight" &&
        currentSection < sections.length - 1 &&
        canProceedToNext()
      ) {
        handleNext();
      } else if (event.key === "ArrowLeft" && currentSection > 0) {
        handlePrevious();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, currentSection, formData]);

  const canProceedToNext = () => {
    switch (currentSection) {
      case 0: // Plan Basics
        return (
          formData.gymId &&
          formData.name.trim() &&
          formData.price > 0 &&
          formData.durationDays > 0
        );
      case 1: // Description & Benefits
        return (
          formData.description.trim() &&
          formData.benefits.filter((b) => b.trim()).length > 0
        );
      case 2: // Preview & Calculations
        return true; // Always can proceed from preview
      default:
        return true;
    }
  };

  const handleNext = () => {
    if (canProceedToNext()) {
      setCurrentSection((prev) => Math.min(prev + 1, sections.length - 1));
    } else {
      toast.error("Please complete all required fields before proceeding");
    }
  };

  const handlePrevious = () => {
    setCurrentSection((prev) => Math.max(prev - 1, 0));
  };

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.gymId) newErrors.gymId = "Please select a gym";
    if (!formData.name.trim()) newErrors.name = "Plan name is required";
    if (formData.name.length > 100)
      newErrors.name = "Plan name must be less than 100 characters";
    if (formData.price <= 0) newErrors.price = "Price must be greater than 0";
    if (formData.durationDays <= 0)
      newErrors.durationDays = "Duration must be greater than 0";
    if (!formData.description.trim())
      newErrors.description = "Description is required";
    if (formData.benefits.filter((b) => b.trim()).length === 0)
      newErrors.benefits = "At least one benefit is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error("Please fix the errors before submitting");
      return;
    }

    try {
      // Filter out empty benefits
      const validBenefits = formData.benefits.filter((b) => b.trim());
      
      // Add refund policy to benefits if provided
      const allBenefits = [...validBenefits];
      if (formData.refundPolicy.trim()) {
        allBenefits.push(`Refund Policy: ${formData.refundPolicy.trim()}`);
      }

      await createPlanMutation.mutateAsync({
        gymId: formData.gymId,
        name: formData.name.trim(),
        price: formData.price,
        durationDays: formData.durationDays,
        description: formData.description.trim(),
        benefits: allBenefits,
      });
    } catch (error) {
      // Error is handled in the mutation's onError callback
    }
  };

  const handleClose = () => {
    if (!createPlanMutation.isLoading) {
      onClose();
    }
  };

  const addBenefit = () => {
    setFormData((prev) => ({
      ...prev,
      benefits: [...prev.benefits, ""],
    }));
  };

  const removeBenefit = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      benefits: prev.benefits.filter((_, i) => i !== index),
    }));
  };

  const updateBenefit = (index: number, value: string) => {
    setFormData((prev) => ({
      ...prev,
      benefits: prev.benefits.map((benefit, i) =>
        i === index ? value : benefit
      ),
    }));
  };

  const calculatePerDayPrice = () => {
    return formData.price / formData.durationDays;
  };

  const getDurationText = () => {
    if (formData.durationDays === 30) return "1 Month";
    if (formData.durationDays === 90) return "3 Months";
    if (formData.durationDays === 365) return "1 Year";
    if (formData.durationDays < 30) return `${formData.durationDays} Days`;
    if (formData.durationDays < 365)
      return `${Math.round(formData.durationDays / 30)} Months`;
    return `${Math.round(formData.durationDays / 365)} Years`;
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
          className="w-full max-w-6xl max-h-[90vh]  scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600 overflow-y-auto bg-gradient-to-br from-gray-900/95 to-gray-800/95 backdrop-blur-xl border border-gray-800/50 rounded-xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-plan-title"
          aria-describedby="create-plan-description"
        >
          {!isSuccess ? (
            <div className="flex flex-col lg:flex-row h-full">
              {/* Left Panel - Form */}
              <div className="flex-1 flex flex-col min-h-0">
                {/* Header */}
                <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-800/50 flex-shrink-0">
                  <div>
                    <h2
                      id="create-plan-title"
                      className="text-xl sm:text-2xl font-bold text-white mb-1"
                    >
                      Create New Plan
                    </h2>
                    <p
                      id="create-plan-description"
                      className="text-gray-400 text-xs sm:text-sm"
                    >
                      Design a membership plan for your gym
                    </p>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.05, rotate: 90 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleClose}
                    disabled={createPlanMutation.isLoading}
                    className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200 disabled:opacity-50 flex-shrink-0"
                  >
                    <i className="ri-close-line text-lg sm:text-xl"></i>
                  </motion.button>
                </div>

                {/* Section Navigation */}
                <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-800/50 flex-shrink-0">
                  <div className="flex items-center justify-between overflow-x-auto pb-2">
                    {sections.map((section, index) => (
                      <motion.button
                        key={section.id}
                        onClick={() => {
                          if (index < currentSection) {
                            setCurrentSection(index);
                          } else if (
                            index === currentSection + 1 &&
                            canProceedToNext()
                          ) {
                            setCurrentSection(index);
                          }
                        }}
                        disabled={
                          index > currentSection + 1 ||
                          (index === currentSection + 1 && !canProceedToNext())
                        }
                        className={`flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 rounded-lg transition-all duration-200 flex-shrink-0 ${
                          index === currentSection
                            ? "bg-red-500 text-white"
                            : index < currentSection
                            ? "bg-red-500/20 text-red-400 hover:bg-red-500/30"
                            : index === currentSection + 1 && canProceedToNext()
                            ? "bg-gray-700/50 text-gray-300 hover:bg-gray-700"
                            : "bg-gray-800/30 text-gray-500 cursor-not-allowed"
                        }`}
                        whileHover={
                          index <= currentSection ||
                          (index === currentSection + 1 && canProceedToNext())
                            ? { scale: 1.05 }
                            : {}
                        }
                        whileTap={
                          index <= currentSection ? { scale: 0.95 } : {}
                        }
                      >
                        <i className={`${section.icon} text-sm sm:text-lg`}></i>
                        <span className="font-medium text-xs sm:text-sm hidden sm:block">
                          {section.title}
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Form Content */}
                <div className="flex-1 p-4 sm:p-6 overflow-y-auto min-h-0 scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentSection}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.3 }}
                      className="space-y-6"
                    >
                      {/* Section 0: Plan Basics */}
                      {currentSection === 0 && (
                        <div className="space-y-6">
                          <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 }}
                          >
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
                              className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm pr-8 focus:border-red-500 ${
                                errors.gymId
                                  ? "border-red-500"
                                  : "border-gray-700"
                              }`}
                              disabled={gymsLoading}
                            >
                              <option value="">
                                {gymsLoading
                                  ? "Loading gyms..."
                                  : "Choose a gym location"}
                              </option>
                              {gyms.map((gym) => (
                                <option key={gym.id} value={gym.id}>
                                  {gym.name}
                                </option>
                              ))}
                            </select>
                            {errors.gymId && (
                              <p className="text-red-400 text-xs mt-1">
                                {errors.gymId}
                              </p>
                            )}
                          </motion.div>

                          <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                          >
                            <label className="block text-white font-medium mb-2">
                              Plan Name <span className="text-red-400">*</span>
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
                              placeholder="e.g., Premium Monthly, Basic Annual"
                              className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm focus:border-red-500 ${
                                errors.name
                                  ? "border-red-500"
                                  : "border-gray-700"
                              }`}
                            />
                            {errors.name && (
                              <p className="text-red-400 text-xs mt-1">
                                {errors.name}
                              </p>
                            )}
                          </motion.div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <motion.div
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: 0.3 }}
                            >
                              <label className="block text-white font-medium mb-2 text-sm sm:text-base">
                                Duration (Days){" "}
                                <span className="text-red-400">*</span>
                              </label>
                              <input
                                type="number"
                                value={formData.durationDays || ""}
                                onChange={(e) =>
                                  setFormData((prev) => ({
                                    ...prev,
                                    durationDays: Number(e.target.value),
                                  }))
                                }
                                placeholder="30"
                                min="1"
                                className={`w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm focus:border-red-500 ${
                                  errors.durationDays
                                    ? "border-red-500"
                                    : "border-gray-700"
                                }`}
                              />
                              {errors.durationDays && (
                                <p className="text-red-400 text-xs mt-1">
                                  {errors.durationDays}
                                </p>
                              )}
                              <p className="text-gray-400 text-xs mt-1">
                                {formData.durationDays > 0 &&
                                  `≈ ${getDurationText()}`}
                              </p>
                            </motion.div>

                            <motion.div
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: 0.4 }}
                            >
                              <label className="block text-white font-medium mb-2 text-sm sm:text-base">
                                Price <span className="text-red-400">*</span>
                              </label>
                              <div className="relative">
                                <input
                                  type="number"
                                  value={formData.price || ""}
                                  onChange={(e) =>
                                    setFormData((prev) => ({
                                      ...prev,
                                      price: Number(e.target.value),
                                    }))
                                  }
                                  placeholder="2999"
                                  min="0"
                                  step="0.01"
                                  className={`w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm pr-14 sm:pr-16 focus:border-red-500 ${
                                    errors.price
                                      ? "border-red-500"
                                      : "border-gray-700"
                                  }`}
                                />
                                {errors.price && (
                                  <p className="text-red-400 text-xs mt-1">
                                    {errors.price}
                                  </p>
                                )}
                                <select
                                  value={formData.currency}
                                  onChange={(e) =>
                                    setFormData((prev) => ({
                                      ...prev,
                                      currency: e.target.value,
                                    }))
                                  }
                                  className="absolute right-2 top-1/2 -translate-y-1/2 bg-gray-700 border border-gray-600 rounded px-1 sm:px-2 py-1 text-white text-xs"
                                >
                                  <option value="INR">INR</option>
                                  <option value="USD">USD</option>
                                  <option value="EUR">EUR</option>
                                </select>
                              </div>
                              {formData.price > 0 &&
                                formData.durationDays > 0 && (
                                  <p className="text-gray-400 text-xs mt-1">
                                    ₹{calculatePerDayPrice().toFixed(2)} per day
                                  </p>
                                )}
                            </motion.div>
                          </div>

                          {/* Quick Duration Templates */}
                          <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.5 }}
                          >
                            <label className="block text-white font-medium mb-3">
                              Quick Templates
                            </label>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              {[
                                { days: 30, label: "1 Month" },
                                { days: 90, label: "3 Months" },
                                { days: 180, label: "6 Months" },
                                { days: 365, label: "1 Year" },
                              ].map((template) => (
                                <motion.button
                                  key={template.days}
                                  whileHover={{ scale: 1.05 }}
                                  whileTap={{ scale: 0.95 }}
                                  onClick={() =>
                                    setFormData((prev) => ({
                                      ...prev,
                                      durationDays: template.days,
                                    }))
                                  }
                                  className={`px-2 sm:px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all duration-200 ${
                                    formData.durationDays === template.days
                                      ? "bg-red-500 text-white"
                                      : "bg-gray-800/50 text-gray-300 hover:bg-gray-800"
                                  }`}
                                >
                                  {template.label}
                                </motion.button>
                              ))}
                            </div>
                          </motion.div>
                        </div>
                      )}

                      {/* Section 1: Description & Benefits */}
                      {currentSection === 1 && (
                        <div className="space-y-6">
                          <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 }}
                          >
                            <label className="block text-white font-medium mb-2">
                              Plan Description{" "}
                              <span className="text-red-400">*</span>
                            </label>
                            <textarea
                              value={formData.description}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  description: e.target.value,
                                }))
                              }
                              placeholder="Describe what's included in this membership plan..."
                              rows={4}
                              maxLength={500}
                              className={`w-full px-4 py-3 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm resize-none focus:border-red-500 ${
                                errors.description
                                  ? "border-red-500"
                                  : "border-gray-700"
                              }`}
                            />
                            <div className="flex justify-between items-center mt-1">
                              <p className="text-gray-400 text-xs">
                                {formData.description.length}/500 characters
                              </p>
                              {errors.description && (
                                <p className="text-red-400 text-xs">
                                  {errors.description}
                                </p>
                              )}
                            </div>
                          </motion.div>

                          <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                          >
                            <div className="flex items-center justify-between mb-3">
                              <label className="block text-white font-medium">
                                Plan Benefits
                              </label>
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={addBenefit}
                                className="px-3 py-1 bg-red-500/20 text-red-400 rounded-lg text-sm hover:bg-red-500/30 transition-all duration-200 whitespace-nowrap"
                              >
                                <i className="ri-add-line mr-1"></i>
                                Add Benefit
                              </motion.button>
                            </div>
                            <div className="space-y-3">
                              {formData.benefits.map((benefit, index) => (
                                <motion.div
                                  key={index}
                                  initial={{ opacity: 0, x: -20 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  transition={{ delay: index * 0.1 }}
                                  className="flex items-center gap-3"
                                >
                                  <i className="ri-checkbox-circle-line text-green-400 flex-shrink-0"></i>
                                  <input
                                    type="text"
                                    value={benefit}
                                    onChange={(e) =>
                                      updateBenefit(index, e.target.value)
                                    }
                                    placeholder="Enter benefit..."
                                    className="flex-1 px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm"
                                  />
                                  {formData.benefits.length > 1 && (
                                    <motion.button
                                      whileHover={{ scale: 1.1 }}
                                      whileTap={{ scale: 0.9 }}
                                      onClick={() => removeBenefit(index)}
                                      className="w-8 h-8 flex items-center justify-center text-red-400 hover:bg-red-500/20 rounded-lg transition-all duration-200"
                                    >
                                      <i className="ri-close-line"></i>
                                    </motion.button>
                                  )}
                                </motion.div>
                              ))}
                            </div>
                            {errors.benefits && (
                              <p className="text-red-400 text-xs mt-2">
                                {errors.benefits}
                              </p>
                            )}
                          </motion.div>

                          <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                          >
                            <label className="block text-white font-medium mb-2">
                              Refund Policy{" "}
                              <span className="text-gray-400">(Optional)</span>
                            </label>
                            <textarea
                              value={formData.refundPolicy}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  refundPolicy: e.target.value,
                                }))
                              }
                              placeholder="e.g., Full refund within 7 days of purchase"
                              rows={2}
                              maxLength={200}
                              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm resize-none focus:border-red-500"
                            />
                            <p className="text-gray-400 text-xs mt-1">
                              {formData.refundPolicy.length}/200 characters
                            </p>
                          </motion.div>
                        </div>
                      )}

                      {/* Section 2: Preview & Calculations */}
                      {currentSection === 2 && (
                        <div className="space-y-6">
                          <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 }}
                            className="bg-gray-800/30 rounded-lg p-6 border border-gray-700/50"
                          >
                            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                              <i className="ri-calculator-line text-red-400"></i>
                              Plan Calculations
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="bg-gray-800/50 rounded-lg p-4">
                                <p className="text-gray-400 text-sm mb-1">
                                  Total Price
                                </p>
                                <p className="text-white text-2xl font-bold">
                                  {formData.currency === "INR"
                                    ? "₹"
                                    : formData.currency === "USD"
                                    ? "$"
                                    : "€"}
                                  {formData.price.toLocaleString()}
                                </p>
                              </div>
                              <div className="bg-gray-800/50 rounded-lg p-4">
                                <p className="text-gray-400 text-sm mb-1">
                                  Per Day Cost
                                </p>
                                <p className="text-white text-2xl font-bold">
                                  {formData.currency === "INR"
                                    ? "₹"
                                    : formData.currency === "USD"
                                    ? "$"
                                    : "€"}
                                  {formData.price > 0 &&
                                  formData.durationDays > 0
                                    ? calculatePerDayPrice().toFixed(2)
                                    : "0.00"}
                                </p>
                              </div>
                              <div className="bg-gray-800/50 rounded-lg p-4">
                                <p className="text-gray-400 text-sm mb-1">
                                  Duration
                                </p>
                                <p className="text-white text-xl font-semibold">
                                  {getDurationText()}
                                </p>
                                <p className="text-gray-400 text-sm">
                                  ({formData.durationDays} days)
                                </p>
                              </div>
                              <div className="bg-gray-800/50 rounded-lg p-4">
                                <p className="text-gray-400 text-sm mb-1">
                                  Value Rating
                                </p>
                                <div className="flex items-center gap-2">
                                  {(() => {
                                    const perDay = calculatePerDayPrice();
                                    const rating =
                                      perDay < 50
                                        ? 5
                                        : perDay < 100
                                        ? 4
                                        : perDay < 150
                                        ? 3
                                        : perDay < 200
                                        ? 2
                                        : 1;
                                    return Array.from({ length: 5 }, (_, i) => (
                                      <i
                                        key={i}
                                        className={`ri-star-${
                                          i < rating ? "fill" : "line"
                                        } text-yellow-400`}
                                      />
                                    ));
                                  })()}
                                </div>
                              </div>
                            </div>
                          </motion.div>

                          <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            className="bg-gray-800/30 rounded-lg p-6 border border-gray-700/50"
                          >
                            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                              <i className="ri-eye-line text-blue-400"></i>
                              Plan Preview
                            </h3>
                            <div className="bg-gradient-to-br from-gray-800/50 to-gray-700/50 rounded-lg p-6 border border-gray-600/50">
                              <div className="flex justify-between items-start mb-4">
                                <div>
                                  <h4 className="text-white text-xl font-bold">
                                    {formData.name || "Plan Name"}
                                  </h4>
                                  <p className="text-gray-400 text-sm">
                                    {gyms.find((g) => g.id === formData.gymId)
                                      ?.name || "Select a gym"}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <p className="text-red-400 text-2xl font-bold">
                                    {formData.currency === "INR"
                                      ? "₹"
                                      : formData.currency === "USD"
                                      ? "$"
                                      : "€"}
                                    {formData.price.toLocaleString()}
                                  </p>
                                  <p className="text-gray-400 text-sm">
                                    {getDurationText()}
                                  </p>
                                </div>
                              </div>

                              {formData.description && (
                                <p className="text-gray-300 text-sm mb-4">
                                  {formData.description}
                                </p>
                              )}

                              {formData.benefits.filter((b) => b.trim())
                                .length > 0 && (
                                <div className="mb-4">
                                  <p className="text-white font-medium mb-2">
                                    What's included:
                                  </p>
                                  <ul className="space-y-1">
                                    {formData.benefits
                                      .filter((b) => b.trim())
                                      .map((benefit, index) => (
                                        <li
                                          key={index}
                                          className="flex items-center gap-2 text-gray-300 text-sm"
                                        >
                                          <i className="ri-checkbox-circle-line text-green-400 flex-shrink-0"></i>
                                          {benefit}
                                        </li>
                                      ))}
                                  </ul>
                                </div>
                              )}

                              {formData.refundPolicy.trim() && (
                                <div className="pt-3 border-t border-gray-600/50">
                                  <p className="text-gray-400 text-xs mb-1">
                                    Refund Policy:
                                  </p>
                                  <p className="text-gray-300 text-sm">
                                    {formData.refundPolicy}
                                  </p>
                                </div>
                              )}
                            </div>
                          </motion.div>
                        </div>
                      )}

                      {/* Section 3: Review & Create */}
                      {currentSection === 3 && (
                        <div className="space-y-6">
                          <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 }}
                            className="bg-gray-800/30 rounded-lg p-6 border border-gray-700/50"
                          >
                            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                              <i className="ri-check-double-line text-green-400"></i>
                              Final Review
                            </h3>
                            <div className="space-y-4">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                  <p className="text-gray-400 text-sm">Gym</p>
                                  <p className="text-white font-medium">
                                    {gyms.find((g) => g.id === formData.gymId)
                                      ?.name || "Not selected"}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-gray-400 text-sm">
                                    Plan Name
                                  </p>
                                  <p className="text-white font-medium">
                                    {formData.name || "Not set"}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-gray-400 text-sm">Price</p>
                                  <p className="text-white font-medium">
                                    {formData.currency === "INR"
                                      ? "₹"
                                      : formData.currency === "USD"
                                      ? "$"
                                      : "€"}
                                    {formData.price.toLocaleString()}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-gray-400 text-sm">
                                    Duration
                                  </p>
                                  <p className="text-white font-medium">
                                    {getDurationText()}
                                  </p>
                                </div>
                              </div>

                              <div>
                                <p className="text-gray-400 text-sm mb-2">
                                  Description
                                </p>
                                <p className="text-white text-sm bg-gray-800/50 rounded p-3">
                                  {formData.description ||
                                    "No description provided"}
                                </p>
                              </div>

                              <div>
                                <p className="text-gray-400 text-sm mb-2">
                                  Benefits (
                                  {
                                    formData.benefits.filter((b) => b.trim())
                                      .length
                                  }
                                  )
                                </p>
                                <div className="bg-gray-800/50 rounded p-3">
                                  {formData.benefits.filter((b) => b.trim())
                                    .length > 0 ? (
                                    <ul className="space-y-1">
                                      {formData.benefits
                                        .filter((b) => b.trim())
                                        .map((benefit, index) => (
                                          <li
                                            key={index}
                                            className="flex items-center gap-2 text-white text-sm"
                                          >
                                            <i className="ri-checkbox-circle-line text-green-400 flex-shrink-0"></i>
                                            {benefit}
                                          </li>
                                        ))}
                                    </ul>
                                  ) : (
                                    <p className="text-gray-400 text-sm">
                                      No benefits added
                                    </p>
                                  )}
                                </div>
                              </div>

                              {formData.refundPolicy.trim() && (
                                <div>
                                  <p className="text-gray-400 text-sm mb-2">
                                    Refund Policy
                                  </p>
                                  <p className="text-white text-sm bg-gray-800/50 rounded p-3">
                                    {formData.refundPolicy}
                                  </p>
                                </div>
                              )}
                            </div>
                          </motion.div>

                          {errors.submit && (
                            <motion.div
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="bg-red-500/10 border border-red-500/20 rounded-lg p-4"
                            >
                              <div className="flex items-center gap-2">
                                <i className="ri-error-warning-line text-red-400"></i>
                                <p className="text-red-400 text-sm">
                                  {errors.submit}
                                </p>
                              </div>
                            </motion.div>
                          )}

                          <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4"
                          >
                            <div className="flex items-start gap-3">
                              <i className="ri-information-line text-blue-400 flex-shrink-0 mt-0.5"></i>
                              <div>
                                <p className="text-blue-400 font-medium text-sm mb-1">
                                  Ready to create this plan?
                                </p>
                                <p className="text-gray-300 text-sm">
                                  Once created, this plan will be available for
                                  member subscriptions. You can always edit or
                                  disable it later from the plans management
                                  page.
                                </p>
                              </div>
                            </div>
                          </motion.div>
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
                    disabled={
                      currentSection === 0 || createPlanMutation.isLoading
                    }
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
                      disabled={createPlanMutation.isLoading}
                      className="flex-1 sm:flex-none px-3 sm:px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 disabled:opacity-50 text-sm"
                    >
                      Cancel
                    </motion.button>

                    {currentSection < sections.length - 1 ? (
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleNext}
                        disabled={
                          createPlanMutation.isLoading || !canProceedToNext()
                        }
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
                        disabled={createPlanMutation.isLoading}
                        className="flex-1 sm:flex-none px-4 sm:px-6 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 disabled:opacity-50 text-sm"
                      >
                        {createPlanMutation.isLoading ? (
                          <>
                            <i className="ri-loader-4-line animate-spin mr-2"></i>
                            Creating...
                          </>
                        ) : (
                          <>
                            <i className="ri-add-line mr-2"></i>
                            Create Plan
                          </>
                        )}
                      </motion.button>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Panel - Help */}
              <div className="hidden lg:block w-80 bg-gray-800/30 border-l border-gray-800/50 p-6 overflow-y-auto scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600">
                <h3 className="text-white font-bold mb-4 flex items-center gap-2">
                  <i className="ri-lightbulb-line text-yellow-400"></i>
                  Plan Creation Tips
                </h3>
                <div className="space-y-4 text-sm">
                  {currentSection === 0 && (
                    <div className="p-3 bg-gray-800/50 rounded-lg">
                      <h4 className="text-white font-medium mb-2">
                        Plan Basics:
                      </h4>
                      <ul className="text-gray-400 space-y-1">
                        <li>• Choose descriptive plan names</li>
                        <li>• Longer plans = better per-day value</li>
                        <li>• Round prices for easier calculation</li>
                        <li>• Consider seasonal promotions</li>
                      </ul>
                    </div>
                  )}
                  {currentSection === 1 && (
                    <div className="p-3 bg-gray-800/50 rounded-lg">
                      <h4 className="text-white font-medium mb-2">
                        Description & Benefits:
                      </h4>
                      <ul className="text-gray-400 space-y-1">
                        <li>• Be specific about what's included</li>
                        <li>• Highlight unique features</li>
                        <li>• Use action-oriented language</li>
                        <li>• Keep benefits concise and clear</li>
                      </ul>
                    </div>
                  )}
                  {currentSection === 2 && (
                    <div className="p-3 bg-gray-800/50 rounded-lg">
                      <h4 className="text-white font-medium mb-2">
                        Preview & Calculations:
                      </h4>
                      <ul className="text-gray-400 space-y-1">
                        <li>• Check per-day cost competitiveness</li>
                        <li>• Ensure plan details are accurate</li>
                        <li>• Review value proposition</li>
                        <li>• Consider member perspective</li>
                      </ul>
                    </div>
                  )}
                  {currentSection === 3 && (
                    <div className="p-3 bg-gray-800/50 rounded-lg">
                      <h4 className="text-white font-medium mb-2">
                        Final Review:
                      </h4>
                      <ul className="text-gray-400 space-y-1">
                        <li>• Double-check all information</li>
                        <li>• Verify pricing is correct</li>
                        <li>• Ensure benefits are complete</li>
                        <li>• Plan will be available immediately</li>
                      </ul>
                    </div>
                  )}

                  <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                    <h4 className="text-blue-400 font-medium mb-2">Pro Tip:</h4>
                    <p className="text-gray-300">
                      {currentSection === 0 &&
                        "Start with popular durations like 1, 3, 6, or 12 months for better member adoption."}
                      {currentSection === 1 &&
                        "Focus on benefits that differentiate your gym from competitors."}
                      {currentSection === 2 &&
                        "A good per-day cost is typically under ₹100 for premium plans."}
                      {currentSection === 3 &&
                        "You can always edit or disable plans later from the management dashboard."}
                    </p>
                  </div>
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
                Plan Created Successfully!
              </h2>
              <p className="text-gray-400 mb-8">
                "{formData.name}" is now available for member subscriptions
              </p>

              <div className="flex gap-3 justify-center">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    setIsSuccess(false);
                    setCurrentSection(0);
                    setFormData({
                      gymId: "",
                      name: "",
                      durationDays: 30,
                      price: 0,
                      currency: "INR",
                      description: "",
                      benefits: [
                        "Access to all gym equipment",
                        "Free Wi-Fi",
                        "Locker facility",
                      ],
                      refundPolicy: "Full refund within 7 days of purchase",
                    });
                    setErrors({});
                  }}
                  className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 whitespace-nowrap"
                >
                  <i className="ri-add-line mr-2"></i>
                  Create Another
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleClose}
                  className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 whitespace-nowrap"
                >
                  <i className="ri-eye-line mr-2"></i>
                  Done
                </motion.button>
              </div>
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
