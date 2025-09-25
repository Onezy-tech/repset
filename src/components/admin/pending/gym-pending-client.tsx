"use client";
import { api } from "@/trpc";
import { motion } from "framer-motion";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getRazorpayClientConfig, logClientConfig } from "../../../lib/utils/clientConfig";
import { logRazorpayConfigStatus, validateClientRazorpayConfig } from "../../../lib/utils/razorpayValidation";
import RazorpayDebug from "../../debug/RazorpayDebug";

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
  status: "PENDING_APPROVAL" | "ON_TRIAL" | "ACTIVE" | "SUSPENDED" | "EXPIRED" | "CLOSED";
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
  const [selectedPlan, setSelectedPlan] = useState<string>("");
  const [isPaymentLoading, setIsPaymentLoading] = useState(false);
  const [isTrialLoading, setIsTrialLoading] = useState(false);
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);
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
  const createPaymentOrderMutation =
    api.platform.subscription.createPaymentOrder.useMutation();
  const verifyPaymentMutation =
    api.platform.subscription.verifyPayment.useMutation();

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

  // Load Razorpay script
  useEffect(() => {
    const loadRazorpayScript = () => {
      return new Promise((resolve) => {
        if (typeof window !== 'undefined' && window.Razorpay) {
          console.log("Razorpay already loaded");
          setRazorpayLoaded(true);
          resolve(true);
          return;
        }

        console.log("Loading Razorpay script...");

        // Validate configuration before loading script
        logRazorpayConfigStatus(false);
        logClientConfig();

        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        script.onload = () => {
          console.log("Razorpay script loaded successfully");
          setRazorpayLoaded(true);
          resolve(true);
        };
        script.onerror = (error) => {
          console.error("Failed to load Razorpay script:", error);
          showToastMessage("error", "Failed to load payment system. Please check your internet connection and try again.");
          resolve(false);
        };
        document.body.appendChild(script);
      });
    };

    loadRazorpayScript();
  }, [showToastMessage]);

  // Handle status changes and show notifications
  useEffect(() => {
    if (gymData?.status === "ACTIVE") {
      showToastMessage(
        "success",
        "🎉 Congratulations! Your gym has been approved!"
      );
      
      // Automatically redirect to dashboard after a short delay
      setTimeout(() => {
        router.push(`/${gymData.id}/admin/dashboard`);
      }, 2000);
    }
  }, [gymData?.status, gymData?.id, router]);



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
      showToastMessage("error", "Please select a valid subscription plan.");
      return;
    }

    setIsTrialLoading(true);

    try {
      // Create subscription with trial-first logic (this will start the trial)
      const subscriptionResult = await createSubscriptionMutation.mutateAsync({
        planId: selectedPlan,
      });

      if (!subscriptionResult.success || !subscriptionResult.data) {
        throw new Error("Failed to create trial subscription");
      }

      showToastMessage(
        "success",
        `🎉 Trial activated! Your ${selectedPlanData.name} plan trial has started. You can pay anytime before the trial ends to continue with the same plan duration.`
      );

      // Invalidate all relevant tRPC caches and refetch
      await utils.gym.invalidate();
      await utils.platform.subscription.invalidate();
      // Specifically invalidate gym.byId queries which are used by useGymAccess
      await utils.gym.byId.invalidate();
      await refetch();
      
      // Small delay to ensure cache updates propagate
      setTimeout(() => {
        router.refresh();
      }, 1000);
    } catch (error) {
      console.error("Trial activation failed:", error);
      showToastMessage("error", "Failed to activate trial. Please try again.");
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

      // Create Razorpay payment order
      if (!subscriptionId) {
        throw new Error("Subscription ID is required");
      }

      const orderResult = await createPaymentOrderMutation.mutateAsync({
        subscriptionId,
      });

      if (!orderResult.success || !orderResult.data) {
        throw new Error("Failed to create payment order");
      }

      const { orderId, amount, currency } = orderResult.data;

      // Log client configuration for debugging
      logClientConfig();

      // Validate Razorpay configuration
      const configValidation = validateClientRazorpayConfig();

      if (!configValidation.isValid) {
        console.error("Razorpay configuration errors:", configValidation.errors);
        throw new Error(`Razorpay configuration error: ${configValidation.errors.join(', ')}`);
      }

      // Get Razorpay configuration using robust method
      let razorpayConfig;
      try {
        razorpayConfig = getRazorpayClientConfig();
      } catch (error) {
        console.error("Failed to get Razorpay configuration:", error);
        throw new Error("Razorpay is not properly configured. Please contact support.");
      }

      // Initialize Razorpay payment
      const options = {
        key: razorpayConfig.keyId,
        amount: amount,
        currency: currency,
        name: "RepSet Platform",
        description: `${selectedPlanData.name} Plan Subscription`,
        order_id: orderId,
        handler: async function (response: any) {
          try {
            // Ensure subscriptionId is defined
            if (!subscriptionId) {
              throw new Error("Subscription ID is missing");
            }

            // Verify payment
            const verificationResult = await verifyPaymentMutation.mutateAsync({
              subscriptionId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });

            if (verificationResult.success) {
              showToastMessage(
                "success",
                "🎉 Payment successful! Your gym has been submitted for approval and will be reviewed within 24-48 hours."
              );
              
              // Invalidate all relevant tRPC caches and refetch
              await utils.gym.invalidate();
              await utils.platform.subscription.invalidate();
              // Specifically invalidate gym.byId queries which are used by useGymAccess
              await utils.gym.byId.invalidate();
              await refetch();
              
              // Small delay to ensure cache updates propagate
              setTimeout(() => {
                router.refresh();
              }, 1000);
            } else {
              throw new Error("Payment verification failed");
            }
          } catch (verifyError) {
            console.error("Payment verification failed:", verifyError);
            showToastMessage("error", "Payment verification failed. Please contact support.");
          } finally {
            setIsPaymentLoading(false);
          }
        },
        modal: {
          ondismiss: function () {
            setIsPaymentLoading(false);
            showToastMessage("info", "Payment cancelled by user.");
          },
        },
        theme: {
          color: "#dc2626", // red-600
        },
      };

      // Check if Razorpay is loaded
      if (!razorpayLoaded || !window.Razorpay) {
        throw new Error("Razorpay SDK not loaded. Please refresh the page and try again.");
      }

      console.log("Initializing Razorpay with options:", {
        ...options,
        key: options.key ? `${options.key.substring(0, 8)}...` : 'undefined'
      });

      const rzp = new window.Razorpay(options);

      // Add error handler for Razorpay initialization
      rzp.on('payment.failed', function (response: any) {
        console.error('Razorpay payment failed:', response);
        showToastMessage("error", `Payment failed: ${response.error?.description || 'Unknown error'}`);
        setIsPaymentLoading(false);
      });

      rzp.open();

    } catch (error) {
      console.error("Payment failed:", error);
      showToastMessage("error", "Payment failed. Please try again.");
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
    return undefined;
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
    <div className="relative min-h-screen bg-gray-950 text-white">
      {/* Toast */}
      {showToast.show && (
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -50 }}
          className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-lg border ${showToast.type === "success"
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
                  <h2 className="text-xl font-bold">Complete Your Subscription</h2>
                  <div className="ml-auto px-3 py-1 bg-red-600/20 text-red-400 text-sm rounded-full border border-red-600/30">
                    Required
                  </div>
                </div>

                <div className="mb-6 p-4 bg-amber-900/20 border border-amber-700/30 rounded-lg">
                  <div className="flex items-center gap-3 text-amber-400">
                    <i className="ri-information-line text-lg"></i>
                    <div>
                      <p className="font-medium">Choose Your Payment Timing</p>
                      <p className="text-sm text-amber-300/80">
                        Your gym has been registered successfully! Select a plan and choose when to pay.
                        Both options give you the same total plan duration.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Plan Duration Guarantee */}
                <div className="mb-6 p-4 bg-blue-900/20 border border-blue-700/30 rounded-lg">
                  <div className="flex items-center gap-3 text-blue-400">
                    <i className="ri-shield-check-line text-lg"></i>
                    <div>
                      <p className="font-medium">Plan Duration Guarantee</p>
                      <p className="text-sm text-blue-300/80">
                        Whether you pay now or at the end of your trial, you'll receive the full plan duration.
                        Trial users who pay later get the same subscription length as immediate payers.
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
                        className={`relative p-4 rounded-lg border-2 cursor-pointer transition-all ${selectedPlan === plan.id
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
                          <h3 className="font-bold text-lg mb-2">{plan.name}</h3>
                          <div className="mb-3">
                            <span className="text-2xl font-bold">
                              ₹{plan.price.toLocaleString()}
                            </span>
                            <span className="text-gray-400">/month</span>
                          </div>

                          {/* Trial Information */}
                          <div className="mb-3 px-2 py-1 bg-blue-600/20 text-blue-400 text-xs rounded-full border border-blue-600/30">
                            Trial available
                          </div>

                          <div className="text-xs text-gray-400 mb-4">
                            {plan.description}
                          </div>
                          <ul className="text-sm space-y-2">
                            {plan.features.map((feature: any) => (
                              <li
                                key={feature}
                                className="flex items-center gap-2"
                              >
                                <div className="w-3 h-3 flex items-center justify-center">
                                  <i className="ri-check-line text-green-400 text-xs"></i>
                                </div>
                                {feature}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </motion.div>
                    ))}
                </div>

                {/* Payment Options Section */}
                <div className="bg-gray-800/50 rounded-lg p-4 mb-6">
                  <h4 className="font-semibold text-white mb-3 flex items-center gap-2">
                    <div className="w-5 h-5 flex items-center justify-center">
                      <i className="ri-payment-line text-blue-400"></i>
                    </div>
                    Choose Your Payment Option
                  </h4>
                  <p className="text-sm text-gray-400 mb-4">
                    Both options give you the same plan duration. Choose what works best for you.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Pay Now Option */}
                    <div className="bg-gradient-to-br from-red-900/20 to-red-800/20 border border-red-600/30 rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-5 h-5 flex items-center justify-center">
                          <i className="ri-bank-card-line text-red-400"></i>
                        </div>
                        <h5 className="font-semibold text-red-400">Pay Now</h5>
                      </div>
                      <p className="text-sm text-gray-300 mb-3">
                        Complete payment immediately and get instant access to your full plan duration.
                      </p>
                      <button
                        onClick={handlePayment}
                        disabled={isPaymentLoading || !razorpayLoaded || isTrialLoading}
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
                            Pay Now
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
                        <h5 className="font-semibold text-blue-400">Pay at End of Trial</h5>
                      </div>
                      <p className="text-sm text-gray-300 mb-3">
                        Start your trial now and pay later. Same plan duration guaranteed.
                      </p>
                      <button
                        onClick={handleTrialActivation}
                        disabled={isTrialLoading || isPaymentLoading}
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
                            Start Trial
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-4 pt-4 border-t border-gray-800">
                  <div className="text-sm text-gray-400 flex items-center gap-2">
                    <div className="w-4 h-4 flex items-center justify-center">
                      <i className="ri-time-line"></i>
                    </div>
                    Typical review time: 24-48 hours
                  </div>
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
                        className={`w-8 h-8 rounded-full flex items-center justify-center ${step.status === "completed"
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
              ) : gymData.status === "ON_TRIAL" ? (
                <div className="bg-blue-500/20 border border-blue-500/30 rounded-lg p-4 mb-4">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-5 h-5 flex items-center justify-center">
                      <i className="ri-time-line text-blue-400"></i>
                    </div>
                    <span className="font-semibold text-blue-400">
                      Trial Active!
                    </span>
                  </div>
                  <p className="text-sm text-gray-300">
                    Your trial is active. You can access your dashboard and explore all features.
                  </p>
                </div>
              ) : null}

              <Link
                href={
                  gymData.status === "ACTIVE" || gymData.status === "ON_TRIAL"
                    ? `/${gymData.id}/admin/dashboard`
                    : "#"
                }
              >
                <button
                  disabled={gymData.status !== "ACTIVE" && gymData.status !== "ON_TRIAL"}
                  className={`w-full py-3 px-6 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors ${gymData.status === "ACTIVE" || gymData.status === "ON_TRIAL"
                    ? "bg-red-600 hover:bg-red-700 text-white"
                    : "bg-gray-800 text-gray-500 cursor-not-allowed"
                    }`}
                  title={
                    gymData.status !== "ACTIVE" && gymData.status !== "ON_TRIAL"
                      ? "Available after approval or trial activation"
                      : ""
                  }
                >
                  {gymData.status === "ACTIVE" || gymData.status === "ON_TRIAL" ? (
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
                    className={`h-2 rounded-full ${gymData.completeness >= 100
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
                      className={`w-2 h-2 rounded-full ${gymData.hasActiveSubscription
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
                      className={`w-2 h-2 rounded-full ${gymData.status === "ON_TRIAL"
                        ? "bg-blue-400"
                        : gymData.status === "PENDING_APPROVAL" ||
                          gymData.status === "ACTIVE"
                          ? "bg-blue-400"
                          : "bg-gray-600"
                        }`}
                    />
                    <span
                      className={
                        gymData.status === "ON_TRIAL"
                          ? "text-blue-400"
                          : gymData.status === "PENDING_APPROVAL" ||
                            gymData.status === "ACTIVE"
                            ? "text-blue-400"
                            : "text-gray-400"
                      }
                    >
                      {gymData.status === "ON_TRIAL" ? "Trial Active" : "Under Review"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-2 h-2 rounded-full ${gymData.status === "ACTIVE"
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

      {/* Debug Component */}
      <RazorpayDebug />
    </div>
  );
}