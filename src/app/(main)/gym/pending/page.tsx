"use client";

import { useState, useEffect, useCallback, useMemo, Suspense } from "react";

// Force dynamic rendering to prevent static generation issues with Clerk
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const revalidate = 0;
import { motion } from "framer-motion";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/trpc";

// TypeScript interfaces
interface VerificationStep {
  id: string;
  label: string;
  status: string;
  timestamp: string | null | undefined;
}

interface GymData {
  id: string;
  name: string;
  city: string;
  status: "PENDING_APPROVAL" | "ACTIVE" | "SUSPENDED" | "CLOSED";
  completeness: number;
  hasActiveSubscription: boolean;
  paymentStatus: string | null;
  verificationSteps: VerificationStep[];
  subscriptionPlan?: string | null;
  subscriptionAmount?: any;
  createdAt: string;
  lastUpdated: string;
}

interface ToastState {
  show: boolean;
  type: "success" | "error" | "info";
  message: string;
}

function GymPendingPageContent() {
  const searchParams = useSearchParams();
  const gymId = searchParams.get("gymId") || "";

  const [gymData, setGymData] = useState<GymData | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<string>("");
  const [isPaymentLoading, setIsPaymentLoading] = useState(false);
  const [showToast, setShowToast] = useState<ToastState>({
    show: false,
    type: "info",
    message: "",
  });

  // tRPC queries and mutations
  // Use useMemo to stabilize the query options
  const queryOptions = useMemo(
    () => ({
      enabled: !!gymId,
      refetchInterval:
        gymData?.hasActiveSubscription && gymData?.status !== "ACTIVE"
          ? 30000
          : (false as const),
    }),
    [gymId, gymData?.hasActiveSubscription, gymData?.status]
  );

  const {
    data: gymStatusData,
    isLoading,
    error,
    refetch,
  } = api.gym.status.getStatus.useQuery({ gymId }, queryOptions);

  const { data: platformPlans } = api.platform.plan.getAll.useQuery();
  const { data: mySubscription } = api.platform.subscription.getMy.useQuery();

  const createSubscriptionMutation =
    api.platform.subscription.create.useMutation();
  const processPaymentMutation =
    api.platform.subscription.processPayment.useMutation();

  // Update gym data when query data changes
  useEffect(() => {
    if (gymStatusData?.success && gymStatusData.data) {
      setGymData(gymStatusData.data);
    }
  }, [gymStatusData]);

  // Set default selected plan - separate useEffect to avoid dependency issues
  useEffect(() => {
    if (
      !selectedPlan &&
      platformPlans?.success &&
      platformPlans.data &&
      platformPlans.data.length > 0
    ) {
      // Find professional plan or default to first plan
      const professionalPlan = platformPlans.data.find(
        (p: any) => p.name.toLowerCase() === "professional"
      );
      setSelectedPlan(professionalPlan?.id || platformPlans.data[0].id);
    }
  }, [platformPlans, selectedPlan]);

  // Handle status changes and show notifications
  useEffect(() => {
    if (gymData?.status === "ACTIVE") {
      showToastMessage(
        "success",
        "🎉 Congratulations! Your gym has been approved!"
      );
    }
  }, [gymData?.status]);

  // Helper function to show toast messages
  const showToastMessage = useCallback(
    (type: ToastState["type"], message: string) => {
      setShowToast({ show: true, type, message });
    },
    []
  );

  const handlePayment = async () => {
    if (
      !gymData ||
      !selectedPlan ||
      !platformPlans?.success ||
      !platformPlans.data
    )
      return;

    const selectedPlanData = platformPlans.data.find(
      (plan: any) => plan.id === selectedPlan
    );
    if (!selectedPlanData) {
      showToastMessage("error", "Please select a valid subscription plan.");
      return;
    }

    setIsPaymentLoading(true);

    try {
      // First create subscription if it doesn't exist
      let subscriptionId = mySubscription?.data?.id;

      if (!subscriptionId) {
        const subscriptionResult = await createSubscriptionMutation.mutateAsync(
          {
            planId: selectedPlan,
          }
        );

        if (!subscriptionResult.success || !subscriptionResult.data) {
          throw new Error("Failed to create subscription");
        }

        subscriptionId = subscriptionResult.data.id;
      }

      // Process payment
      const paymentResult = await processPaymentMutation.mutateAsync({
        subscriptionId,
        planId: selectedPlan,
        amount: selectedPlanData.price,
      });

      if (paymentResult.success) {
        showToastMessage(
          "success",
          "🎉 Payment successful! Your gym has been submitted for approval and will be reviewed within 24-48 hours."
        );

        // Refetch gym status to get updated data
        refetch();
      } else {
        throw new Error("Payment processing failed");
      }
    } catch (error) {
      console.error("Payment failed:", error);
      showToastMessage("error", "Payment failed. Please try again.");
    } finally {
      setIsPaymentLoading(false);
    }
  };

  const handleSupportTicket = () => {
    // Implement support ticket creation
    showToastMessage("info", "Support ticket feature coming soon!");
  };

  const handleRetryConnection = useCallback(async () => {
    try {
      await refetch();
      showToastMessage("success", "Connection restored!");
    } catch (error) {
      showToastMessage(
        "error",
        "Still having connection issues. Please try again."
      );
    }
  }, [refetch, showToastMessage]);

  const getStatusBadgeColor = (status: GymData["status"]) => {
    switch (status) {
      case "ACTIVE":
        return "bg-green-500/20 text-green-400 border-green-500/30";
      case "SUSPENDED":
        return "bg-red-500/20 text-red-400 border-red-500/30";
      case "CLOSED":
        return "bg-gray-500/20 text-gray-400 border-gray-500/30";
      default:
        return "bg-amber-500/20 text-amber-400 border-amber-500/30";
    }
  };

  const getStatusText = (status: GymData["status"]) => {
    switch (status) {
      case "ACTIVE":
        return "Approved";
      case "SUSPENDED":
        return "Suspended";
      case "CLOSED":
        return "Closed";
      default:
        return "Pending Approval";
    }
  };

  // Toast auto-hide
  useEffect(() => {
    if (showToast.show) {
      const timer = setTimeout(() => {
        setShowToast({ show: false, type: "info", message: "" });
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [showToast.show]);

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Loading gym information...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !gymData) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-red-600/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="ri-error-warning-line text-red-400 text-2xl"></i>
          </div>
          <h1 className="text-2xl font-bold mb-2">Unable to Load Gym Data</h1>
          <p className="text-gray-400 mb-6">
            {error?.message ||
              "We couldn't find information for this gym. Please check the URL or contact support."}
          </p>
          <div className="space-y-3">
            <button
              onClick={() => refetch()}
              className="w-full bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-lg font-medium transition-colors"
            >
              Retry
            </button>
            <Link
              href="/"
              className="block w-full bg-gray-800 hover:bg-gray-700 text-white py-2 px-4 rounded-lg font-medium transition-colors"
            >
              Go Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Toast */}
      {showToast.show && (
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -50 }}
          className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-lg border ${
            showToast.type === "success"
              ? "bg-green-500/20 text-green-400 border-green-500/30 backdrop:blur-2xl "
              : showToast.type === "error"
              ? "bg-red-500/20 text-red-400 border-red-500/30"
              : "bg-blue-500/20 text-blue-400 border-blue-500/30"
          }`}
        >
          {showToast.message}
        </motion.div>
      )}

      {/* Network Error Toast */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed top-4 right-4 z-50 px-6 py-3 rounded-lg bg-orange-500/20 text-orange-400 border border-orange-500/30 flex items-center gap-3"
        >
          <div className="w-4 h-4 flex items-center justify-center">
            <i className="ri-wifi-off-line"></i>
          </div>
          <span>Connection error</span>
          <button
            onClick={handleRetryConnection}
            className="text-orange-300 hover:text-orange-200 underline text-sm"
          >
            Retry
          </button>
        </motion.div>
      )}

      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-6 h-6 flex items-center justify-center">
              <i className="ri-error-warning-line text-amber-400 text-xl"></i>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold">
              Your gym is {`${gymData.status}`}
            </h1>
            <button
              onClick={() => refetch()}
              className="ml-4 p-2 text-gray-400 hover:text-white transition-colors"
              title="Refresh status"
            >
              <i className="ri-refresh-line text-lg"></i>
            </button>
          </div>
          <p className="text-gray-400 text-lg mb-6 max-w-2xl mx-auto">
            {!gymData.hasActiveSubscription
              ? "Complete your subscription to proceed with gym approval. Our team will review your gym once payment is confirmed."
              : "Your subscription is active! Our team is reviewing your gym and will notify you once approved."}
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <div
              className={`px-4 py-2 rounded-full border ${getStatusBadgeColor(
                gymData.status
              )}`}
            >
              {getStatusText(gymData.status)}
            </div>
            <div className="text-gray-300">
              <span className="font-semibold">{gymData.name}</span> •{" "}
              {gymData.city}
            </div>
            <div className="px-3 py-1 bg-gray-800 rounded-full text-sm">
              {gymData.completeness}% Complete
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Step 1: Subscription & Payment */}
            {!gymData.hasActiveSubscription && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-gradient-to-r from-red-900/20 to-orange-900/20 rounded-xl p-6 border border-red-700/30"
              >
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center text-sm font-bold">
                    1
                  </div>
                  <h2 className="text-xl font-bold">
                    Complete Your Subscription
                  </h2>
                  <div className="ml-auto px-3 py-1 bg-red-600/20 text-red-400 text-sm rounded-full border border-red-600/30">
                    Required
                  </div>
                </div>

                <div className="mb-6 p-4 bg-amber-900/20 border border-amber-700/30 rounded-lg">
                  <div className="flex items-center gap-3 text-amber-400">
                    <i className="ri-information-line text-lg"></i>
                    <div>
                      <p className="font-medium">
                        Payment Required for Approval
                      </p>
                      <p className="text-sm text-amber-300/80">
                        Your gym has been registered successfully! To proceed
                        with the approval process, please select a subscription
                        plan and complete payment.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  {platformPlans?.success &&
                    platformPlans.data &&
                    platformPlans.data.map((plan: any) => (
                      <motion.div
                        key={plan.id}
                        whileHover={{ scale: 1.02 }}
                        className={`relative p-4 rounded-lg border-2 cursor-pointer transition-all ${
                          selectedPlan === plan.id
                            ? "border-red-600 bg-red-600/10"
                            : "border-gray-700 hover:border-gray-600"
                        }`}
                        onClick={() => setSelectedPlan(plan.id)}
                      >
                        {(plan as any).name.toLowerCase() ===
                          "professional" && (
                          <div className="absolute -top-2 left-1/2 transform -translate-x-1/2">
                            <span className="bg-red-600 text-white text-xs px-2 py-1 rounded-full">
                              Most Popular
                            </span>
                          </div>
                        )}
                        <div className="text-center">
                          <h3 className="font-bold text-lg mb-2">
                            {plan.name}
                          </h3>
                          <div className="mb-3">
                            <span className="text-2xl font-bold">
                              ₹{plan.price.toLocaleString()}
                            </span>
                            <span className="text-gray-400">/month</span>
                          </div>
                          <div className="text-xs text-gray-400 mb-4">
                            {plan.description}
                          </div>
                          <ul className="text-sm space-y-2">
                            {plan.features.map((feature: any) => (
                              <li
                                key={feature.id}
                                className="flex items-center gap-2"
                              >
                                <div className="w-3 h-3 flex items-center justify-center">
                                  <i className="ri-check-line text-green-400 text-xs"></i>
                                </div>
                                {feature.name}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </motion.div>
                    ))}
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-gray-800">
                  <div className="text-sm text-gray-400 flex items-center gap-2">
                    <div className="w-4 h-4 flex items-center justify-center">
                      <i className="ri-time-line"></i>
                    </div>
                    Typical review time: 24-48 hours
                  </div>
                  <button
                    onClick={handlePayment}
                    disabled={isPaymentLoading}
                    className="bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
                  >
                    {isPaymentLoading ? (
                      <>
                        <div className="w-4 h-4 flex items-center justify-center">
                          <i className="ri-loader-4-line animate-spin"></i>
                        </div>
                        Processing...
                      </>
                    ) : (
                      <>
                        <div className="w-4 h-4 flex items-center justify-center">
                          <i className="ri-bank-card-line"></i>
                        </div>
                        Process Payment (Demo)
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            )}

            {/* Active Subscription Badge */}
            {gymData.hasActiveSubscription && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-green-500/20 border border-green-500/30 rounded-xl p-4 flex items-center gap-3"
              >
                <div className="w-6 h-6 flex items-center justify-center">
                  <i className="ri-check-circle-line text-green-400 text-xl"></i>
                </div>
                <div>
                  <h3 className="font-semibold text-green-400">
                    Subscription Active
                  </h3>
                  <p className="text-sm text-gray-400">
                    {gymData.subscriptionPlan && gymData.subscriptionAmount
                      ? `${gymData.subscriptionPlan} Plan - ₹${Number(
                          gymData.subscriptionAmount
                        ).toLocaleString()}/month`
                      : "Platform subscription active"}
                  </p>
                </div>
              </motion.div>
            )}

            {/* Step 2: Verification Status */}
            {gymData.hasActiveSubscription && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-gray-900 rounded-xl p-6 border border-gray-800"
              >
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center text-sm font-bold">
                    2
                  </div>
                  <h2 className="text-xl font-bold">Verification Status</h2>
                  {isLoading && (
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <div className="w-3 h-3 flex items-center justify-center">
                        <i className="ri-refresh-line animate-spin text-xs"></i>
                      </div>
                      Checking status...
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  {gymData.verificationSteps.map((step) => (
                    <motion.div
                      key={step.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 }}
                      className="flex items-center gap-4"
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          step.status === "completed"
                            ? "bg-green-500 text-white"
                            : step.status === "current"
                            ? "bg-blue-500 text-white"
                            : "bg-gray-700 text-gray-400"
                        }`}
                      >
                        {step.status === "completed" ? (
                          <i className="ri-check-line text-sm"></i>
                        ) : step.status === "current" ? (
                          <i className="ri-time-line text-sm"></i>
                        ) : (
                          <div className="w-2 h-2 bg-current rounded-full" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium">{step.label}</div>
                        {step.timestamp && (
                          <div className="text-sm text-gray-400">
                            {new Date(step.timestamp).toLocaleString()}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Dashboard Access */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-gray-900 rounded-xl p-6 border border-gray-800"
            >
              <h3 className="text-xl font-bold mb-4">Access Your Dashboard</h3>

              {gymData.status === "ACTIVE" ? (
                <div className="bg-green-500/20 border border-green-500/30 rounded-lg p-4 mb-4">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-5 h-5 flex items-center justify-center">
                      <i className="ri-check-circle-line text-green-400"></i>
                    </div>
                    <span className="font-semibold text-green-400">
                      Congratulations!
                    </span>
                  </div>
                  <p className="text-sm text-gray-300">
                    Your gym has been approved. You can now access your full
                    dashboard.
                  </p>
                </div>
              ) : null}

              <Link
                href={
                  gymData.status === "ACTIVE"
                    ? `/${gymData.id}/admin/dashboard`
                    : "#"
                }
              >
                <button
                  disabled={gymData.status !== "ACTIVE"}
                  className={`w-full py-3 px-6 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors ${
                    gymData.status === "ACTIVE"
                      ? "bg-red-600 hover:bg-red-700 text-white"
                      : "bg-gray-800 text-gray-500 cursor-not-allowed"
                  }`}
                  title={
                    gymData.status !== "ACTIVE"
                      ? "Available after approval"
                      : ""
                  }
                >
                  {gymData.status === "ACTIVE" ? (
                    <>
                      Go to Dashboard
                      <div className="w-4 h-4 flex items-center justify-center">
                        <i className="ri-arrow-right-line"></i>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="w-4 h-4 flex items-center justify-center">
                        <i className="ri-shield-line"></i>
                      </div>
                      Available after approval
                    </>
                  )}
                </button>
              </Link>

              {/* Additional Info */}
              <div className="mt-4 p-3 bg-gray-800/50 rounded-lg">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-400">Gym ID:</span>
                  <span className="font-mono text-gray-300">{gymData.id}</span>
                </div>
                <div className="flex items-center justify-between text-sm mt-2">
                  <span className="text-gray-400">Last Updated:</span>
                  <span className="text-gray-300">
                    {new Date(gymData.lastUpdated).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Support Card */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-gray-900 rounded-xl p-6 border border-gray-800"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-5 h-5 flex items-center justify-center">
                  <i className="ri-question-line text-blue-400"></i>
                </div>
                <h3 className="font-bold">Need Help?</h3>
              </div>
              <p className="text-gray-400 text-sm mb-4">
                We respond within one business day to all support requests.
              </p>
              <div className="space-y-3">
                <button
                  onClick={handleSupportTicket}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-medium flex items-center gap-2 transition-colors"
                >
                  <div className="w-4 h-4 flex items-center justify-center">
                    <i className="ri-message-3-line"></i>
                  </div>
                  Create Support Ticket
                </button>
                <a
                  href="tel:+911234567890"
                  className="w-full bg-gray-800 hover:bg-gray-700 text-white py-2 px-4 rounded-lg font-medium flex items-center gap-2 transition-colors"
                >
                  <div className="w-4 h-4 flex items-center justify-center">
                    <i className="ri-phone-line"></i>
                  </div>
                  Call Support
                </a>
              </div>
            </motion.div>

            {/* Progress Card */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
              className="bg-gray-900 rounded-xl p-6 border border-gray-800"
            >
              <h3 className="font-bold mb-4">Setup Progress</h3>
              <div className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span>Profile Complete</span>
                  <span>{gymData.completeness}%</span>
                </div>
                <div className="w-full bg-gray-800 rounded-full h-2">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${gymData.completeness}%` }}
                    transition={{ duration: 1, delay: 0.5 }}
                    className={`h-2 rounded-full ${
                      gymData.completeness >= 100
                        ? "bg-green-600"
                        : gymData.completeness >= 75
                        ? "bg-blue-600"
                        : "bg-red-600"
                    }`}
                  />
                </div>

                {/* Progress Steps */}
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-2 h-2 rounded-full ${
                        gymData.hasActiveSubscription
                          ? "bg-green-400"
                          : "bg-gray-600"
                      }`}
                    />
                    <span
                      className={
                        gymData.hasActiveSubscription
                          ? "text-green-400"
                          : "text-gray-400"
                      }
                    >
                      Subscription Active
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-2 h-2 rounded-full ${
                        gymData.status === "PENDING_APPROVAL" ||
                        gymData.status === "ACTIVE"
                          ? "bg-blue-400"
                          : "bg-gray-600"
                      }`}
                    />
                    <span
                      className={
                        gymData.status === "PENDING_APPROVAL" ||
                        gymData.status === "ACTIVE"
                          ? "text-blue-400"
                          : "text-gray-400"
                      }
                    >
                      Under Review
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-2 h-2 rounded-full ${
                        gymData.status === "ACTIVE"
                          ? "bg-green-400"
                          : "bg-gray-600"
                      }`}
                    />
                    <span
                      className={
                        gymData.status === "ACTIVE"
                          ? "text-green-400"
                          : "text-gray-400"
                      }
                    >
                      Approved & Active
                    </span>
                  </div>
                </div>

                <div className="text-xs text-gray-400 pt-2 border-t border-gray-800">
                  {gymData.completeness >= 100
                    ? "Profile complete! Waiting for approval."
                    : "Complete your profile to speed up the review process."}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function GymPendingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-400">Loading gym information...</p>
          </div>
        </div>
      }
    >
      <GymPendingPageContent />
    </Suspense>
  );
}
