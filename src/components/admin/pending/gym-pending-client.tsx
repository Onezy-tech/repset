"use client";
import { api } from "@/trpc";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getRazorpayClientConfig, logClientConfig } from "../../../lib/utils/clientConfig";
import { logRazorpayConfigStatus, validateClientRazorpayConfig } from "../../../lib/utils/razorpayValidation";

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
  status: "PENDING" | "ON_TRIAL" | "ACTIVE" | "SUSPENDED" | "EXPIRED" | "CLOSED";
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

// Declare Razorpay global type
declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function GymPendingClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const utils = api.useUtils();
  const gymId = searchParams?.get("gymId") || "";
  const [gymData, setGymData] = useState<GymData | null>(null);

  // Debug: Log gymId to help troubleshoot
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('[GymPendingClient] gymId from URL:', gymId);
    }
  }, [gymId]);
  const [selectedPlan, setSelectedPlan] = useState<string>("");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [isPaymentLoading, setIsPaymentLoading] = useState(false);
  const [isTrialLoading, setIsTrialLoading] = useState(false);
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);
  const [showToast, setShowToast] = useState<ToastState>({
    show: false,
    type: "info",
    message: "",
  });

  // tRPC queries and mutations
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

  // Debug: Log query state
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('[GymPendingClient] Query state:', {
        isLoading,
        hasData: !!gymStatusData,
        hasError: !!error,
        gymData: gymData,
        queryEnabled: !!gymId
      });
      if (error) {
        console.error('[GymPendingClient] Query error:', error);
      }
    }
  }, [isLoading, gymStatusData, error, gymData, gymId]);

  const { data: platformPlans } = api.platform.plan.getAll.useQuery();
  const { data: mySubscription } = api.platform.subscription.getMy.useQuery();

  // Ensure platform plans exist when component mounts
  const { data: plansEnsured } = api.platform.plan.ensurePlansExist.useQuery(undefined, {
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    retry: 1,
  });

  const createSubscriptionMutation =
    api.platform.subscription.create.useMutation();
  const createPaymentOrderMutation =
    api.platform.subscription.createPaymentOrder.useMutation();
  const verifyPaymentMutation =
    api.platform.subscription.verifyPayment.useMutation();

  // Update gym data when query data changes
  useEffect(() => {
    if (gymStatusData?.success && gymStatusData.data) {
      setGymData(gymStatusData.data);
    } else if (gymStatusData && !gymStatusData.success) {
      // Query returned but was not successful
      if (process.env.NODE_ENV === 'development') {
        console.error('[GymPendingClient] Query returned unsuccessful:', gymStatusData);
      }
    }
  }, [gymStatusData]);

  // Set default selected plan
  useEffect(() => {
    if (
      !selectedPlan &&
      platformPlans?.success &&
      platformPlans.data &&
      platformPlans.data.length > 0
    ) {
      const professionalPlan = platformPlans.data.find(
        (p: any) => p.name.toLowerCase() === "professional"
      );
      setSelectedPlan(professionalPlan?.id || platformPlans.data[0]?.id || "");
    }
  }, [platformPlans, selectedPlan]);

  // Helper function to show toast messages
  const showToastMessage = useCallback(
    (type: ToastState["type"], message: string) => {
      setShowToast({ show: true, type, message });
    },
    []
  );


  console.log("gymData", gymData)
  // Load Razorpay script
  useEffect(() => {
    const loadRazorpayScript = () => {
      return new Promise((resolve) => {
        if (typeof window !== "undefined" && window.Razorpay) {
          setRazorpayLoaded(true);
          resolve(true);
          return;
        }

        logRazorpayConfigStatus(false);
        logClientConfig();

        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        script.onload = () => {
          setRazorpayLoaded(true);
          resolve(true);
        };
        script.onerror = (error) => {
          process.env.NODE_ENV === "development" &&
            console.error("Failed to load Razorpay script:", error);
          showToastMessage(
            "error",
            "Could not load payment system. Check your connection and try again."
          );
          resolve(false);
        };
        document.body.appendChild(script);
      });
    };

    loadRazorpayScript();
  }, [showToastMessage]);

  // Handle status changes and show notifications
  useEffect(() => {
    if (gymData?.status === "ACTIVE" || gymData?.status === "ON_TRIAL") {
      const statusMessage = gymData.status === "ACTIVE"
        ? "Your gym is approved! Redirecting to dashboard..."
        : "Trial started! Redirecting to dashboard...";

      showToastMessage("success", statusMessage);

      setTimeout(() => {
        router.push(`/${gymData.id}/admin/dashboard`);
      }, 1500);
    }
  }, [gymData?.status, gymData?.id, router, showToastMessage]);

  const handleTrialActivation = async () => {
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
      showToastMessage("error", "Please select a valid plan.");
      return;
    }

    setIsTrialLoading(true);

    try {
      const subscriptionResult = await createSubscriptionMutation.mutateAsync({
        planId: selectedPlan,
        billingCycle: billingCycle,
      });

      if (!subscriptionResult.success || !subscriptionResult.data) {
        throw new Error("Failed to create trial subscription");
      }

      showToastMessage(
        "success",
        `Trial started for ${selectedPlanData.name}. Redirecting to dashboard...`
      );

      // Invalidate and refetch to get updated gym status
      await utils.gym.invalidate();
      await utils.platform.subscription.invalidate();
      if (utils.gym.byId) {
        await utils.gym.byId.invalidate();
      }
      await refetch();

      // Redirect to dashboard after status update
      setTimeout(() => {
        router.push(`/${gymId}/admin/dashboard`);
      }, 1500);
    } catch (error) {
      process.env.NODE_ENV === "development" &&
        console.error("Trial activation failed:", error);
      showToastMessage("error", "Could not start trial. Please try again.");
    } finally {
      setIsTrialLoading(false);
    }
  };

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
      showToastMessage("error", "Please select a valid plan.");
      return;
    }

    setIsPaymentLoading(true);

    try {
      const orderResult = await createPaymentOrderMutation.mutateAsync({
        planId: selectedPlan,
        billingCycle: billingCycle,
      });

      if (!orderResult.success || !orderResult.data) {
        throw new Error("Failed to create payment order");
      }

      const { orderId, amount, currency } = orderResult.data;

      logClientConfig();

      const configValidation = validateClientRazorpayConfig();

      if (!configValidation.isValid) {
        process.env.NODE_ENV === "development" &&
          console.error("Razorpay configuration errors:", configValidation.errors);
        throw new Error(`Razorpay configuration error`);
      }

      let razorpayConfig;
      try {
        razorpayConfig = getRazorpayClientConfig();
      } catch (error) {
        process.env.NODE_ENV === "development" &&
          console.error("Failed to get Razorpay configuration:", error);
        throw new Error("Razorpay is not configured. Please contact support.");
      }

      const options = {
        key: razorpayConfig.keyId,
        amount: amount,
        currency: currency,
        name: "RepSet Platform",
        description: `${selectedPlanData.name} Plan`,
        order_id: orderId,
        handler: async function (response: any) {
          try {
            const verificationResult = await verifyPaymentMutation.mutateAsync({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });

            if (verificationResult.success) {
              showToastMessage(
                "success",
                "Payment successful! Redirecting to dashboard..."
              );

              // Invalidate and refetch to get updated gym status
              await utils.gym.invalidate();
              await utils.platform.subscription.invalidate();
              if (utils.gym.byId) {
                await utils.gym.byId.invalidate();
              }
              await refetch();

              // Redirect to dashboard after status update
              setTimeout(() => {
                router.push(`/${gymId}/admin/dashboard`);
              }, 1500);
            } else {
              throw new Error("Payment verification failed");
            }
          } catch (verifyError) {
            process.env.NODE_ENV === "development" &&
              console.error("Payment verification failed:", verifyError);
            showToastMessage(
              "error",
              "Payment verification failed. Please contact support."
            );
          } finally {
            setIsPaymentLoading(false);
          }
        },
        modal: {
          ondismiss: function () {
            setIsPaymentLoading(false);
            showToastMessage("info", "Payment cancelled.");
          },
        },
        theme: {
          color: "#dc2626",
        },
      };

      if (!razorpayLoaded || !window.Razorpay) {
        throw new Error("Razorpay SDK not loaded. Refresh and try again.");
      }

      console.log("Razorpay configuration loaded:", razorpayLoaded ? "success" : "failed");

      const rzp = new window.Razorpay(options);

      rzp.on("payment.failed", function (response: any) {
        process.env.NODE_ENV === "development" &&
          console.error("Razorpay payment failed:", response);
        showToastMessage(
          "error",
          `Payment failed: ${response.error?.description || "Unknown error"}`
        );
        setIsPaymentLoading(false);
      });

      rzp.open();
    } catch (error) {
      process.env.NODE_ENV === "development" &&
        console.error("Payment failed:", error);
      showToastMessage("error", "Payment failed. Please try again.");
      setIsPaymentLoading(false);
    }
  };

  const handleSupportTicket = () => {
    showToastMessage("info", "Support ticket feature coming soon.");
  };

  const handleRetryConnection = useCallback(async () => {
    try {
      await refetch();
      showToastMessage("success", "Connection restored.");
    } catch (error) {
      showToastMessage(
        "error",
        "Still facing connection issues. Please try again."
      );
    }
  }, [refetch, showToastMessage]);

  const getStatusBadgeColor = (status: GymData["status"]) => {
    switch (status) {
      case "ACTIVE":
        return "bg-green-500/20 text-green-400 border-green-500/30";
      case "ON_TRIAL":
        return "bg-blue-500/20 text-blue-400 border-blue-500/30";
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
      case "ON_TRIAL":
        return "On Trial";
      case "SUSPENDED":
        return "Suspended";
      case "CLOSED":
        return "Closed";
      default:
        return "Pending";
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
    return undefined;
  }, [showToast.show]);

  // Handle missing gymId
  if (!gymId) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center px-4">
        <div className="text-center max-w-md w-full">
          <div className="w-12 h-12 md:w-16 md:h-16 bg-amber-600/20 rounded-full flex items-center justify-center mx-auto mb-3 md:mb-4">
            <i className="ri-error-warning-line text-amber-400 text-xl md:text-2xl"></i>
          </div>
          <h1 className="text-xl md:text-2xl font-bold mb-2">Gym ID Missing</h1>
          <p className="text-gray-400 mb-4 md:mb-6 text-sm md:text-base">
            No gym ID was provided. Please complete the gym registration process.
          </p>
          <div className="space-y-3">
            <Link
              href="/register"
              className="block w-full bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-lg font-medium transition-colors text-sm md:text-base"
            >
              Register New Gym
            </Link>
            <Link
              href="/"
              className="block w-full bg-gray-800 hover:bg-gray-700 text-white py-2 px-4 rounded-lg font-medium transition-colors text-sm md:text-base"
            >
              Go Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center px-4">
        <div className="text-center">
          <div className="w-10 h-10 md:w-12 md:h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto mb-3 md:mb-4"></div>
          <p className="text-gray-400 text-sm md:text-base">Loading gym information...</p>
          {process.env.NODE_ENV === 'development' && (
            <p className="text-gray-500 text-xs mt-2">Gym ID: {gymId}</p>
          )}
        </div>
      </div>
    );
  }

  // Error state
  if (error || !gymData) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center px-4">
        <div className="text-center max-w-md w-full">
          <div className="w-12 h-12 md:w-16 md:h-16 bg-red-600/20 rounded-full flex items-center justify-center mx-auto mb-3 md:mb-4">
            <i className="ri-error-warning-line text-red-400 text-xl md:text-2xl"></i>
          </div>
          <h1 className="text-xl md:text-2xl font-bold mb-2">Unable to Load Gym Data</h1>
          <p className="text-gray-400 mb-4 md:mb-6 text-sm md:text-base">
            {error?.message ||
              "We couldn't find information for this gym. Please check the URL or contact support."}
          </p>
          <div className="space-y-3">
            <button
              onClick={() => refetch()}
              className="w-full bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-lg font-medium transition-colors text-sm md:text-base"
            >
              Retry
            </button>
            <Link
              href="/"
              className="block w-full bg-gray-800 hover:bg-gray-700 text-white py-2 px-4 rounded-lg font-medium transition-colors text-sm md:text-base"
            >
              Go Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-gray-950 text-white overflow-x-hidden">
      {/* Toast */}
      {showToast.show && (
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -50 }}
          className={`fixed top-4 left-4 right-4 md:left-auto md:right-4 md:max-w-md z-50 px-4 md:px-6 py-3 rounded-lg border ${showToast.type === "success"
            ? "bg-green-500/20 text-green-400 border-green-500/30 backdrop:blur-2xl "
            : showToast.type === "error"
              ? "bg-red-500/20 text-red-400 border-red-500/30"
              : "bg-blue-500/20 text-blue-400 border-blue-500/30"
            }`}
        >
          <p className="text-sm md:text-base break-words">{showToast.message}</p>
        </motion.div>
      )}

      {/* Network Error Toast */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed top-4 left-4 right-4 md:left-auto md:right-4 md:max-w-md z-50 px-4 md:px-6 py-3 rounded-lg bg-orange-500/20 text-orange-400 border border-orange-500/30 flex items-center gap-2 md:gap-3 text-sm md:text-base"
        >
          <div className="w-4 h-4 flex items-center justify-center flex-shrink-0">
            <i className="ri-wifi-off-line"></i>
          </div>
          <span className="flex-1">Connection error</span>
          <button
            onClick={handleRetryConnection}
            className="text-orange-300 hover:text-orange-200 underline text-sm flex-shrink-0"
          >
            Retry
          </button>
        </motion.div>
      )}

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 md:py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8 md:mb-12"
        >
          <div className="flex items-center justify-center gap-2 md:gap-3 mb-3 md:mb-4 flex-wrap">
            <div className="w-5 h-5 md:w-6 md:h-6 flex items-center justify-center">
              <i className="ri-error-warning-line text-amber-400 text-lg md:text-xl"></i>
            </div>
            <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold px-2">
              Your gym is {getStatusText(gymData.status)}
            </h1>
            <button
              onClick={() => refetch()}
              className="p-2 text-gray-400 hover:text-white transition-colors"
              title="Refresh status"
            >
              <i className="ri-refresh-line text-base md:text-lg"></i>
            </button>
          </div>
          <p className="text-gray-400 text-sm md:text-base lg:text-lg mb-4 md:mb-6 max-w-2xl mx-auto px-4">
            {!gymData.hasActiveSubscription
              ? "Complete your subscription to move your gym to review."
              : "Your subscription is active. We’re reviewing your gym and will update you soon."}
          </p>
          <div className="flex items-center justify-center gap-2 md:gap-4 flex-wrap px-4">
            <div
              className={`px-3 md:px-4 py-1.5 md:py-2 rounded-full border text-sm md:text-base ${getStatusBadgeColor(
                gymData.status
              )}`}
            >
              {getStatusText(gymData.status)}
            </div>
            <div className="text-gray-300 text-sm md:text-base">
              <span className="font-semibold">{gymData.name}</span> •{" "}
              {gymData.city}
            </div>
            <div className="px-2 md:px-3 py-1 bg-gray-800 rounded-full text-xs md:text-sm">
              {gymData.completeness}% Complete
            </div>
          </div>
        </motion.div>

        <div>
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Step 1: Subscription & Payment */}
            {!gymData.hasActiveSubscription && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-gradient-to-r from-red-900/20 to-orange-900/20 rounded-xl p-4 md:p-6 border border-red-700/30"
              >
                <div className="flex items-center gap-2 md:gap-3 mb-4 md:mb-6 flex-wrap">
                  <div className="w-6 h-6 md:w-8 md:h-8 bg-red-600 rounded-full flex items-center justify-center text-xs md:text-sm font-bold">
                    1
                  </div>
                  <h2 className="text-lg md:text-xl font-bold">Choose Your Plan</h2>
                  <div className="ml-auto px-2 md:px-3 py-1 bg-red-600/20 text-red-400 text-xs md:text-sm rounded-full border border-red-600/30">
                    Required
                  </div>
                </div>

                {/* Billing Cycle Toggle */}
                <div className="flex justify-center mb-4 md:mb-6">
                  <div className="bg-gray-800 rounded-lg p-1 flex">
                    <button
                      onClick={() => setBillingCycle("monthly")}
                      className={`px-3 md:px-4 py-1.5 md:py-2 rounded-md text-xs md:text-sm font-medium transition-colors ${billingCycle === "monthly"
                        ? "bg-red-600 text-white"
                        : "text-gray-400 hover:text-white"
                        }`}
                    >
                      Monthly
                    </button>
                    <button
                      onClick={() => setBillingCycle("yearly")}
                      className={`px-3 md:px-4 py-1.5 md:py-2 rounded-md text-xs md:text-sm font-medium transition-colors relative ${billingCycle === "yearly"
                        ? "bg-red-600 text-white"
                        : "text-gray-400 hover:text-white"
                        }`}
                    >
                      Yearly
                      <span className="absolute -top-1 -right-1 bg-green-500 text-white text-xs px-1 rounded-full">
                        10% OFF
                      </span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  {platformPlans?.success &&
                    platformPlans.data &&
                    platformPlans.data.map((plan: any) => {
                      const monthlyPrice = Number(plan.price);
                      const yearlyPrice = monthlyPrice * 12 * 0.9; // 10% discount for yearly
                      const displayPrice =
                        billingCycle === "yearly" ? yearlyPrice : monthlyPrice;
                      const pricePerMonth =
                        billingCycle === "yearly" ? yearlyPrice / 12 : monthlyPrice;

                      return (
                        <motion.div
                          key={plan.id}
                          whileHover={{ scale: 1.02 }}
                          className={`relative p-4 rounded-lg border-2 cursor-pointer transition-all ${selectedPlan === plan.id
                            ? "border-red-600 bg-red-600/10"
                            : "border-gray-700 hover:border-gray-600"
                            }`}
                          onClick={() => setSelectedPlan(plan.id)}
                        >
                          {(plan as any).name.toLowerCase() === "professional" && (
                            <div className="absolute -top-2 left-1/2 transform -translate-x-1/2">
                              <span className="bg-red-600 text-white text-xs px-2 py-1 rounded-full">
                                Most Popular
                              </span>
                            </div>
                          )}

                          {billingCycle === "yearly" && (
                            <div className="absolute -top-2 -right-2">
                              <span className="bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                                Save 10%
                              </span>
                            </div>
                          )}

                          <div className="text-center">
                            <h3 className="font-bold text-lg mb-2">{plan.name}</h3>

                            {/* Pricing Display */}
                            <div className="mb-3">
                              <div className="flex items-center justify-center gap-2">
                                <span className="text-2xl font-bold">
                                  ₹{Math.round(displayPrice).toLocaleString()}
                                </span>
                                <span className="text-gray-400">
                                  /{billingCycle === "yearly" ? "year" : "month"}
                                </span>
                              </div>

                              {billingCycle === "yearly" && (
                                <div className="text-sm text-gray-400 mt-1">
                                  <span className="line-through">
                                    ₹{(monthlyPrice * 12).toLocaleString()}
                                  </span>
                                  <span className="text-green-400 ml-2">
                                    ₹{Math.round(pricePerMonth).toLocaleString()}/month
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Trial Information */}
                            <div className="mb-3 space-y-1">
                              <div className="px-2 py-1 bg-blue-600/20 text-blue-400 text-xs rounded-full border border-blue-600/30">
                                {plan.trialDuration || 7}-day free trial
                              </div>
                              {billingCycle === "yearly" && (
                                <div className="px-2 py-1 bg-green-600/20 text-green-400 text-xs rounded-full border border-green-600/30">
                                  10% yearly discount
                                </div>
                              )}
                            </div>

                            <div className="text-xs text-gray-400 mb-4">
                              {plan.description}
                            </div>

                            <ul className="text-sm space-y-2">
                              {plan.features?.map((feature: any) => (
                                <li key={feature} className="flex items-center gap-2">
                                  <div className="w-3 h-3 flex items-center justify-center">
                                    <i className="ri-check-line text-green-400 text-xs"></i>
                                  </div>
                                  {feature}
                                </li>
                              ))}

                              <li className="flex items-center gap-2 pt-2 border-t border-gray-700">
                                <div className="w-3 h-3 flex items-center justify-center">
                                  <i className="ri-building-line text-blue-400 text-xs"></i>
                                </div>
                                <span className="text-blue-400">
                                  {plan.gymLimit === -1
                                    ? "Unlimited gyms"
                                    : `Up to ${plan.gymLimit} gym${plan.gymLimit > 1 ? "s" : ""
                                    }`}
                                </span>
                              </li>
                            </ul>
                          </div>
                        </motion.div>
                      );
                    })}
                </div>

                {/* Payment Options Section */}
                <div className="bg-gray-800/50 rounded-lg p-3 md:p-4 mb-4 md:mb-6">
                  <h4 className="font-semibold text-white mb-2 md:mb-3 flex items-center gap-2 text-sm md:text-base">
                    <div className="w-4 h-4 md:w-5 md:h-5 flex items-center justify-center">
                      <i className="ri-payment-line text-blue-400"></i>
                    </div>
                    Payment Options
                  </h4>
                  <p className="text-xs md:text-sm text-gray-400 mb-3 md:mb-4">
                    You always keep your trial days. Pay now for a discount, or start a
                    free trial and pay later.
                  </p>

                  {/* Pricing Summary */}
                  {selectedPlan &&
                    platformPlans?.success &&
                    platformPlans.data && (
                      <div className="bg-gray-900/50 rounded-lg p-3 md:p-4 mb-4 border border-gray-700">
                        {(() => {
                          const plan = platformPlans.data.find(
                            (p: any) => p.id === selectedPlan
                          );
                          if (!plan) return null;

                          const monthlyPrice = Number(plan.price);
                          const yearlyBasePrice = monthlyPrice * 12;
                          const yearlyWithDiscount = monthlyPrice * 12 * 0.9;

                          let basePrice,
                            discountedPrice,
                            yearlyDiscount = 0,
                            immediateDiscount = 0;

                          if (billingCycle === "yearly") {
                            basePrice = yearlyBasePrice;
                            yearlyDiscount = yearlyBasePrice - yearlyWithDiscount;
                            discountedPrice = yearlyWithDiscount * 0.9;
                            immediateDiscount = yearlyWithDiscount - discountedPrice;
                          } else {
                            basePrice = monthlyPrice;
                            discountedPrice = monthlyPrice * 0.9;
                            immediateDiscount = basePrice - discountedPrice;
                          }

                          const totalSavings = basePrice - discountedPrice;

                          return (
                            <div className="text-center">
                              <h5 className="font-semibold text-white mb-2 text-sm md:text-base">
                                {plan.name} –{" "}
                                {billingCycle === "yearly" ? "Yearly" : "Monthly"}
                              </h5>
                              <div className="space-y-2">
                                <div className="flex justify-between items-center text-xs md:text-sm">
                                  <span className="text-gray-400">
                                    {billingCycle === "yearly"
                                      ? "Yearly base price:"
                                      : "Monthly base price:"}
                                  </span>
                                  <span className="text-white">
                                    ₹{Math.round(basePrice).toLocaleString()}
                                  </span>
                                </div>
                                {billingCycle === "yearly" && (
                                  <div className="flex justify-between items-center text-green-400 text-xs md:text-sm">
                                    <span>Yearly discount (10%):</span>
                                    <span>
                                      -₹{Math.round(yearlyDiscount).toLocaleString()}
                                    </span>
                                  </div>
                                )}
                                <div className="flex justify-between items-center text-orange-400 text-xs md:text-sm">
                                  <span>Pay-now discount (10%):</span>
                                  <span>
                                    -₹{Math.round(immediateDiscount).toLocaleString()}
                                  </span>
                                </div>
                                <div className="border-t border-gray-600 pt-2">
                                  <div className="flex justify-between items-center text-base md:text-lg font-bold">
                                    <span className="text-white">Total:</span>
                                    <span className="text-green-400">
                                      ₹{Math.round(discountedPrice).toLocaleString()}
                                    </span>
                                  </div>
                                  <div className="text-xs md:text-sm text-gray-400">
                                    {billingCycle === "yearly"
                                      ? `Total savings: ₹${Math.round(
                                        totalSavings
                                      ).toLocaleString()} (~19% off)`
                                      : `Savings: ₹${Math.round(
                                        totalSavings
                                      ).toLocaleString()} (10% off)`}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Pay Now Option */}
                    <div className="bg-gradient-to-br from-red-900/20 to-red-800/20 border border-red-600/30 rounded-lg p-4 relative">
                      <div className="absolute -top-2 -right-2">
                        <span className="bg-orange-500 text-white text-xs px-2 py-1 rounded-full">
                          Extra 10% OFF
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-5 h-5 flex items-center justify-center">
                          <i className="ri-bank-card-line text-red-400"></i>
                        </div>
                        <h5 className="font-semibold text-red-400">Pay Now</h5>
                      </div>

                      <p className="text-sm text-gray-300 mb-3">
                        Pay now to unlock the extra 10% discount and get instant access.
                        Trial days are added on top of your plan.
                      </p>

                      <div className="bg-orange-500/20 border border-orange-500/30 rounded-lg p-2 mb-3">
                        <div className="text-xs text-orange-400 font-medium">
                          Limited-time extra discount on immediate payment.
                        </div>
                      </div>

                      <button
                        onClick={handlePayment}
                        disabled={
                          isPaymentLoading ||
                          !razorpayLoaded ||
                          isTrialLoading ||
                          !selectedPlan
                        }
                        className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
                      >
                        {isPaymentLoading ? (
                          <>
                            <div className="w-4 h-4 flex items-center justify-center">
                              <i className="ri-loader-4-line animate-spin"></i>
                            </div>
                            Processing...
                          </>
                        ) : !razorpayLoaded ? (
                          <>
                            <div className="w-4 h-4 flex items-center justify-center">
                              <i className="ri-loader-4-line animate-spin"></i>
                            </div>
                            Loading...
                          </>
                        ) : (
                          <>
                            <div className="w-4 h-4 flex items-center justify-center">
                              <i className="ri-bank-card-line"></i>
                            </div>
                            Pay Now with 10% OFF
                          </>
                        )}
                      </button>
                    </div>

                    {/* Pay at End of Trial Option */}
                    <div className="bg-gradient-to-br from-blue-900/20 to-blue-800/20 border border-blue-600/30 rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-5 h-5 flex items-center justify-center">
                          <i className="ri-time-line text-blue-400"></i>
                        </div>
                        <h5 className="font-semibold text-blue-400">Start Trial</h5>
                      </div>

                      <p className="text-sm text-gray-300 mb-3">
                        Start your{" "}
                        {platformPlans?.success &&
                          platformPlans.data &&
                          selectedPlan
                          ? platformPlans.data.find(
                            (p: any) => p.id === selectedPlan
                          )?.trialDuration || 7
                          : 7}
                        -day free trial now and pay later. Plan time starts after the
                        trial.
                      </p>

                      <div className="bg-blue-500/20 border border-blue-500/30 rounded-lg p-2 mb-3">
                        <div className="text-xs text-blue-400">
                          You can switch to yearly anytime during trial to get the yearly
                          discount.
                        </div>
                      </div>

                      <button
                        onClick={handleTrialActivation}
                        disabled={isTrialLoading || isPaymentLoading || !selectedPlan}
                        className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
                      >
                        {isTrialLoading ? (
                          <>
                            <div className="w-4 h-4 flex items-center justify-center">
                              <i className="ri-loader-4-line animate-spin"></i>
                            </div>
                            Starting Trial...
                          </>
                        ) : (
                          <>
                            <div className="w-4 h-4 flex items-center justify-center">
                              <i className="ri-play-circle-line"></i>
                            </div>
                            Start Free Trial
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-2 md:gap-4 pt-3 md:pt-4 border-t border-gray-800">
                  <div className="text-xs md:text-sm text-gray-400 flex items-center gap-2">
                    <div className="w-3 h-3 md:w-4 md:h-4 flex items-center justify-center">
                      <i className="ri-time-line"></i>
                    </div>
                    Review time: usually 24–48 hours
                  </div>
                </div>
              </motion.div>
            )}

            {/* Active Subscription Badge */}
            {gymData.hasActiveSubscription && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-green-500/20 border border-green-500/30 rounded-xl p-3 md:p-4 flex items-center gap-2 md:gap-3"
              >
                <div className="w-5 h-5 md:w-6 md:h-6 flex items-center justify-center flex-shrink-0">
                  <i className="ri-check-circle-line text-green-400 text-lg md:text-xl"></i>
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-green-400 text-sm md:text-base">
                    Subscription Active
                  </h3>
                  <p className="text-xs md:text-sm text-gray-400 truncate">
                    {gymData.subscriptionPlan && gymData.subscriptionAmount
                      ? `${gymData.subscriptionPlan} – ₹${Number(
                        gymData.subscriptionAmount
                      ).toLocaleString()}/month`
                      : "Platform subscription is active."}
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
                className="bg-gray-900 rounded-xl p-4 md:p-6 border border-gray-800"
              >
                <div className="flex items-center gap-2 md:gap-3 mb-4 md:mb-6 flex-wrap">
                  <div className="w-6 h-6 md:w-8 md:h-8 bg-red-600 rounded-full flex items-center justify-center text-xs md:text-sm font-bold">
                    2
                  </div>
                  <h2 className="text-lg md:text-xl font-bold">Verification Status</h2>
                  {isLoading && (
                    <div className="flex items-center gap-2 text-xs md:text-sm text-gray-400">
                      <div className="w-3 h-3 flex items-center justify-center">
                        <i className="ri-refresh-line animate-spin text-xs"></i>
                      </div>
                      Checking status...
                    </div>
                  )}
                </div>

                <div className="space-y-3 md:space-y-4">
                  {gymData.verificationSteps.map((step) => (
                    <motion.div
                      key={step.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 }}
                      className="flex items-center gap-3 md:gap-4"
                    >
                      <div
                        className={`w-7 h-7 md:w-8 md:h-8 rounded-full flex items-center justify-center flex-shrink-0 ${step.status === "completed"
                          ? "bg-green-500 text-white"
                          : step.status === "current"
                            ? "bg-blue-500 text-white"
                            : "bg-gray-700 text-gray-400"
                          }`}
                      >
                        {step.status === "completed" ? (
                          <i className="ri-check-line text-xs md:text-sm"></i>
                        ) : step.status === "current" ? (
                          <i className="ri-time-line text-xs md:text-sm"></i>
                        ) : (
                          <div className="w-2 h-2 bg-current rounded-full" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm md:text-base">{step.label}</div>
                        {step.timestamp && (
                          <div className="text-xs md:text-sm text-gray-400 truncate">
                            {new Date(step.timestamp).toLocaleString()}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
