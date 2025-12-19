"use client";

import { RazorpayPaymentForm } from "@/components/payment/RazorpayPaymentForm";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api } from "@/trpc";
import { format } from "date-fns";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

interface UnifiedSubscriptionDashboardProps {
    className?: string;
    onRefresh?: () => void;
    isRefreshing?: boolean;
}

export function UnifiedSubscriptionDashboard({ className, onRefresh, isRefreshing: parentIsRefreshing }: UnifiedSubscriptionDashboardProps) {
    const [showDirectPayment, setShowDirectPayment] = useState(false);
    const [showAutopayModal, setShowAutopayModal] = useState(false);
    const [selectedTab, setSelectedTab] = useState("overview");

    const {
        data: subscriptionData,
        isLoading: subscriptionLoading,
        refetch: refetchSubscription
    } = api.platform.subscription.getMy.useQuery();

    const {
        data: multiGymData,
        isLoading: multiGymLoading,
        refetch: refetchMultiGym
    } = api.platform.subscription.getMultiGymStatus.useQuery();

    const {
        data: billingHistory,
        isLoading: billingLoading,
        refetch: refetchBilling
    } = api.platform.invoice.getUserInvoices.useQuery({ limit: 10 });

    const {
        data: paymentMethods = [],
        refetch: refetchPaymentMethods
    } = api.platform.paymentMethod.getAll.useQuery();

    const cancelSubscriptionMutation = api.platform.subscription.cancelSubscription.useMutation();
    const createCustomerMutation = api.platform.paymentMethod.createRazorpayCustomer.useMutation();
    const createPaymentMethodMutation = api.platform.paymentMethod.create.useMutation();

    const handleDownloadInvoice = async (invoiceId: string) => {
        try {
            // Open the invoice PDF URL directly in a new tab
            const pdfUrl = `/api/invoices/pdf/${invoiceId}`;
            window.open(pdfUrl, '_blank');
        } catch (error) {
            console.error('Failed to download invoice:', error);
            toast.error("Failed to download invoice");
        }
    };

    const handleCancelSubscription = async () => {
        if (!multiGymData?.data?.subscription?.id) return;

        const confirmed = window.confirm(
            "Are you sure you want to cancel your subscription? You'll continue to have access until the end of your current billing period."
        );

        if (!confirmed) return;

        try {
            await cancelSubscriptionMutation.mutateAsync({
                subscriptionId: multiGymData.data.subscription.id,
                cancelAtCycleEnd: true,
            });
            toast.success("Subscription cancelled successfully");
            refetchSubscription();
        } catch (error) {
            toast.error("Failed to cancel subscription");
        }
    };

    const handleDirectPayment = () => {
        setShowDirectPayment(true);
    };

    const handleAutopaySetup = () => {
        if (paymentMethods && paymentMethods.length > 0) {
            // User has payment methods, show the manager
            setShowAutopayModal(true);
        } else {
            // User has no payment methods, directly start the add flow
            handleAddPaymentMethodDirect();
        }
    };

    const handleAddPaymentMethodDirect = async () => {
        // Check if subscription data is available
        if (!subscription?.plan?.price) {
            toast.error("Unable to setup autopay: Subscription information not available");
            return;
        }

        // Load Razorpay script if not already loaded
        if (!window.Razorpay) {
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.async = true;
            await new Promise((resolve, reject) => {
                script.onload = resolve;
                script.onerror = reject;
                document.body.appendChild(script);
            });
        }

        try {
            let customerId = null;

            // Check if user already has a customer ID from existing payment methods
            if (paymentMethods && paymentMethods.length > 0 && paymentMethods[0]) {
                customerId = paymentMethods[0].razorpayCustomerId;
            }

            // If no customer ID, create one
            if (!customerId) {
                const customerResult = await createCustomerMutation.mutateAsync();
                customerId = customerResult.customerId;
            }

            const options = {
                key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
                amount: (subscription?.plan?.price ? Number(subscription.plan.price) * 100 : 100), // Actual subscription amount in paise
                currency: 'INR',
                name: "Setup Auto-Renewal",
                description: `Setting up autopay for ${subscription?.plan?.name || 'your subscription'} - ₹${subscription?.plan?.price || 'N/A'}/month. You will be charged this amount for subscription renewals.`,
                customer_id: customerId,
                handler: async (response: any) => {
                    try {
                        await createPaymentMethodMutation.mutateAsync({
                            methodType: "CARD" as any,
                            lastFourDigits: "1234",
                            cardNetwork: "VISA",
                            nickname: "Auto-Renewal Card ****1234",
                            razorpayTokenId: response.razorpay_payment_id,
                            isDefault: paymentMethods.length === 0,
                        });
                        toast.success(`Auto-renewal setup successfully! ₹${subscription?.plan?.price}/month will be charged automatically for renewals.`);
                        refetchPaymentMethods();
                    } catch (error) {
                        toast.error("Failed to setup auto-renewal. Please try again.");
                    }
                },
                modal: {
                    ondismiss: () => {
                        toast.info("Auto-renewal setup cancelled");
                    },
                },
                theme: {
                    color: "#ef4444",
                },
            };

            const razorpay = new window.Razorpay(options);
            razorpay.open();

        } catch (error) {
            toast.error("Failed to setup auto-renewal. Please try again.");
        }
    };

    const handlePaymentSuccess = (paymentId: string) => {
        setShowDirectPayment(false);
        toast.success("Payment processed successfully!");
        refetchSubscription();
        refetchMultiGym();
        refetchBilling();
    };

    const handlePaymentError = (error: string) => {
        toast.error(`Payment failed: ${error}`);
    };

    const getStatusBadge = (status: string, trialStatus?: string) => {
        if (trialStatus === "ACTIVE") {
            return <span className="px-3 py-1 bg-blue-500/20 text-blue-300 text-sm rounded-full border border-blue-500/30">Trial Active</span>;
        }
        if (trialStatus === "EXPIRING_SOON") {
            return <span className="px-3 py-1 bg-orange-500/20 text-orange-300 text-sm rounded-full border border-orange-500/30">Trial Expiring</span>;
        }

        switch (status) {
            case "ACTIVE":
                return <span className="px-3 py-1 bg-green-500/20 text-green-300 text-sm rounded-full border border-green-500/30">Active</span>;
            case "CANCELLED":
                return <span className="px-3 py-1 bg-red-500/20 text-red-300 text-sm rounded-full border border-red-500/30">Cancelled</span>;
            case "EXPIRED":
                return <span className="px-3 py-1 bg-gray-500/20 text-gray-300 text-sm rounded-full border border-gray-500/30">Expired</span>;
            case "PENDING":
                return <span className="px-3 py-1 bg-yellow-500/20 text-yellow-300 text-sm rounded-full border border-yellow-500/30">Pending</span>;
            default:
                return <span className="px-3 py-1 bg-gray-500/20 text-gray-300 text-sm rounded-full border border-gray-500/30">{status}</span>;
        }
    };

    const getStatusIcon = (status: string, trialStatus?: string) => {
        if (trialStatus === "ACTIVE") {
            return <i className="ri-time-line text-blue-400 text-xl"></i>;
        }
        if (trialStatus === "EXPIRING_SOON") {
            return <i className="ri-error-warning-line text-orange-400 text-xl"></i>;
        }

        switch (status) {
            case "ACTIVE":
                return <i className="ri-check-line text-green-400 text-xl"></i>;
            case "CANCELLED":
            case "EXPIRED":
                return <i className="ri-error-warning-line text-red-400 text-xl"></i>;
            default:
                return <i className="ri-time-line text-gray-400 text-xl"></i>;
        }
    };

    const getGymStatusBadge = (status: string) => {
        switch (status) {
            case "ACTIVE":
                return <span className="px-3 py-1 bg-green-500/20 text-green-300 text-sm rounded-full border border-green-500/30">Active</span>;
            case "ON_TRIAL":
                return <span className="px-3 py-1 bg-blue-500/20 text-blue-300 text-sm rounded-full border border-blue-500/30">On Trial</span>;
            case "EXPIRED":
                return <span className="px-3 py-1 bg-red-500/20 text-red-300 text-sm rounded-full border border-red-500/30">Expired</span>;
            case "SUSPENDED":
                return <span className="px-3 py-1 bg-orange-500/20 text-orange-300 text-sm rounded-full border border-orange-500/30">Suspended</span>;
            case "PENDING":
                return <span className="px-3 py-1 bg-yellow-500/20 text-yellow-300 text-sm rounded-full border border-yellow-500/30">Pending</span>;
            default:
                return <span className="px-3 py-1 bg-gray-500/20 text-gray-300 text-sm rounded-full border border-gray-500/30">{status}</span>;
        }
    };

    if (subscriptionLoading || multiGymLoading) {
        return (
            <div className="space-y-8">
                {/* Header Skeleton */}
                <div className="mb-8">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-12 h-12 bg-gray-800 animate-pulse rounded-xl" />
                        <div>
                            <div className="h-8 w-48 bg-gray-800 animate-pulse rounded mb-2" />
                            <div className="h-4 w-64 bg-gray-800 animate-pulse rounded" />
                        </div>
                    </div>
                </div>

                {/* Content Skeleton */}
                <div className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 p-6">
                    <div className="space-y-6">
                        <div className="h-32 bg-gray-800/50 animate-pulse rounded-lg" />
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="h-40 bg-gray-800/50 animate-pulse rounded-lg" />
                            <div className="h-40 bg-gray-800/50 animate-pulse rounded-lg" />
                            <div className="h-40 bg-gray-800/50 animate-pulse rounded-lg" />
                        </div>
                        <div className="h-64 bg-gray-800/50 animate-pulse rounded-lg" />
                    </div>
                </div>
            </div>
        );
    }

    if (!multiGymData?.data?.subscription) {
        return (
            <div className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 p-8 text-center">
                <div className="w-16 h-16 bg-red-500/20 rounded-xl flex items-center justify-center mx-auto mb-6">
                    <i className="ri-award-line text-red-400 text-2xl"></i>
                </div>
                <h3 className="text-2xl font-bold text-white mb-3">No Active Subscription</h3>
                <p className="text-gray-400 mb-8 max-w-md mx-auto">
                    You don't have an active subscription. Choose a plan to get started with your gym management platform.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <Link
                        href="/#pricing"
                        className="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2"
                    >
                        <i className="ri-award-line"></i>
                        View Plans
                    </Link>
                    <button
                        onClick={handleDirectPayment}
                        className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2"
                    >
                        <i className="ri-play-circle-line"></i>
                        Start Trial Now
                    </button>
                </div>
            </div>
        );
    }

    const subscription = multiGymData?.data?.subscription;
    const gyms = multiGymData?.data?.gyms || [];
    const currentGymCount = gyms.length;
    const gymLimit = subscription?.plan?.gymLimit || 0;
    const isAtGymLimit = gymLimit !== -1 && currentGymCount >= gymLimit;

    // Calculate trial remaining days
    const trialEndDate = subscription?.trialEndDate ? new Date(subscription.trialEndDate) : null;
    const today = new Date();
    const trialRemainingDays = trialEndDate ? Math.max(0, Math.ceil((trialEndDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))) : 0;
    const isTrialExpiringSoon = trialRemainingDays <= 3 && trialRemainingDays > 0;

    return (
        <div className={`space-y-8 ${className}`}>
            {/* Header */}
            <div className="mb-8">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
                    <div className="relative">
                        {/* Background glow */}
                        <div className="absolute -inset-4 bg-gradient-to-r from-red-500/10 via-red-500/5 to-transparent rounded-2xl blur-xl" />

                        <div className="relative">
                            <div className="flex items-center gap-3 mb-2">
                                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center shadow-lg">
                                    <i className="ri-award-line text-white text-xl"></i>
                                </div>
                                <div>
                                    <h1 className="text-3xl font-bold text-white">
                                        Subscription Management
                                    </h1>
                                    <p className="text-gray-400 mt-1">
                                        Manage your subscription, payments, and gym network
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={onRefresh}
                            disabled={parentIsRefreshing}
                            className="px-4 py-2 bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 hover:text-white rounded-lg border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200 flex items-center gap-2 whitespace-nowrap"
                        >
                            <i className={`ri-refresh-line ${parentIsRefreshing ? 'animate-spin' : ''}`}></i>
                            Refresh
                        </button>
                    </div>
                </div>

                {/* Animated underline */}
                <div className="h-px bg-gradient-to-r from-red-500/50 via-red-500/20 to-transparent mt-6" />
            </div>

            {/* Trial Status Alert */}
            {subscription?.trialStatus === "ACTIVE" && (
                <div className={`p-6 border rounded-xl ${isTrialExpiringSoon ? 'border-orange-500/30 bg-orange-900/20' : 'border-blue-500/30 bg-blue-900/20'}`}>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-center space-x-4">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isTrialExpiringSoon ? 'bg-orange-500/20' : 'bg-blue-500/20'}`}>
                                <i className={`ri-time-line text-xl ${isTrialExpiringSoon ? 'text-orange-400' : 'text-blue-400'}`}></i>
                            </div>
                            <div>
                                <h3 className={`font-semibold text-xl ${isTrialExpiringSoon ? 'text-orange-300' : 'text-blue-300'}`}>
                                    {billingHistory?.invoices && billingHistory.invoices.length > 0 ? 'Paid Subscription (Trial Period)' : 'Trial Period Active'}
                                </h3>
                                <p className={`text-sm ${isTrialExpiringSoon ? 'text-orange-400' : 'text-blue-400'}`}>
                                    {billingHistory?.invoices && billingHistory.invoices.length > 0
                                        ? `Your subscription is active and paid. Trial benefits continue for ${trialRemainingDays} more day${trialRemainingDays === 1 ? '' : 's'}.`
                                        : trialRemainingDays > 0
                                            ? `${trialRemainingDays} day${trialRemainingDays === 1 ? '' : 's'} remaining`
                                            : 'Trial expires today'
                                    }
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                            {isTrialExpiringSoon && (
                                <span className="px-3 py-1 bg-orange-500/20 text-orange-300 text-sm rounded-full border border-orange-500/30">
                                    {billingHistory?.invoices && billingHistory.invoices.length > 0 ? 'Trial Ending' : 'Expiring Soon'}
                                </span>
                            )}
                            {/* Only show Pay Now button if no successful payments exist */}
                            {(!billingHistory?.invoices || billingHistory.invoices.length === 0) && (
                                <button
                                    onClick={handleDirectPayment}
                                    className="px-6 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg font-medium transition-all duration-200 flex items-center gap-2"
                                >
                                    <i className="ri-money-dollar-circle-line"></i>
                                    Pay Now
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Trial Expired Alert */}
            {subscription?.trialStatus === "EXPIRED" && (
                <div className="p-6 border border-red-500/30 bg-red-900/20 rounded-xl">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-center space-x-4">
                            <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center">
                                <i className="ri-error-warning-line text-red-400 text-xl"></i>
                            </div>
                            <div>
                                <h3 className="font-semibold text-xl text-red-300">
                                    {billingHistory?.invoices && billingHistory.invoices.length > 0 ? 'Subscription Active' : 'Trial Expired'}
                                </h3>
                                <p className="text-sm text-red-400">
                                    {billingHistory?.invoices && billingHistory.invoices.length > 0
                                        ? 'Your subscription is active and paid. All features are available.'
                                        : 'Your trial has ended. Activate your subscription to continue using all features.'
                                    }
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-col items-end">
                            {/* Only show Activate Now button if no successful payments exist */}
                            {(!billingHistory?.invoices || billingHistory.invoices.length === 0) && (
                                <button
                                    onClick={handleDirectPayment}
                                    className="px-6 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg font-medium transition-all duration-200 flex items-center gap-2"
                                >
                                    <i className="ri-money-dollar-circle-line"></i>
                                    Activate Now
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Main Content Tabs */}
            <div className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 shadow-2xl">
                <div className="border-b border-gray-800 p-6 pb-0">
                    <div className="flex justify-between items-center">
                        <div className="flex space-x-1 bg-gray-800/50 p-1 rounded-lg">
                            <button
                                onClick={() => setSelectedTab("overview")}
                                className={`px-4 py-2 text-sm font-medium rounded-md transition-all duration-200 ${selectedTab === "overview"
                                    ? "bg-red-500 text-white shadow-lg"
                                    : "text-gray-400 hover:text-white hover:bg-gray-700/50"
                                    }`}
                            >
                                <i className="ri-dashboard-line mr-2"></i>
                                Overview
                            </button>
                            <button
                                onClick={() => setSelectedTab("gyms")}
                                className={`px-4 py-2 text-sm font-medium rounded-md transition-all duration-200 ${selectedTab === "gyms"
                                    ? "bg-red-500 text-white shadow-lg"
                                    : "text-gray-400 hover:text-white hover:bg-gray-700/50"
                                    }`}
                            >
                                <i className="ri-building-line mr-2"></i>
                                Gyms
                            </button>
                            <button
                                onClick={() => setSelectedTab("billing")}
                                className={`px-4 py-2 text-sm font-medium rounded-md transition-all duration-200 ${selectedTab === "billing"
                                    ? "bg-red-500 text-white shadow-lg"
                                    : "text-gray-400 hover:text-white hover:bg-gray-700/50"
                                    }`}
                            >
                                <i className="ri-file-list-3-line mr-2"></i>
                                Billing
                            </button>
                        </div>

                        {/* Setup Auto-Renewal Button */}
                        <button
                            onClick={handleAutopaySetup}
                            className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg font-medium transition-all duration-200 flex items-center gap-2"
                            title={`Setup automatic payments for subscription renewals (₹${subscription?.plan?.price || 'N/A'}/month)`}
                        >
                            <i className="ri-bank-line"></i>
                            Setup Auto-Renewal
                        </button>
                    </div>
                </div>

                {/* Tab Content */}
                <div className="p-6">
                    {/* Overview Tab */}
                    {selectedTab === "overview" && (
                        <div className="space-y-6">
                            {/* Current Plan */}
                            <div className="bg-gray-800/30 border border-gray-700/50 rounded-xl p-6">
                                <div className="flex items-center gap-2 mb-4">
                                    <i className="ri-award-line text-red-400 text-xl"></i>
                                    <h3 className="text-lg font-semibold text-white">Current Plan</h3>
                                </div>
                                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 border border-gray-700/30 rounded-lg bg-gray-800/20">
                                    <div className="flex items-center space-x-4">
                                        <div className="w-12 h-12 rounded-xl bg-red-500/20 flex items-center justify-center">
                                            {getStatusIcon(subscription.status, subscription.trialStatus)}
                                        </div>
                                        <div>
                                            <h4 className="font-semibold text-xl text-white">{subscription.plan.name}</h4>
                                            <p className="text-sm text-gray-400">
                                                Platform subscription plan
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                        {getStatusBadge(subscription.status, subscription.trialStatus)}
                                        <div className="text-right">
                                            <p className="text-3xl font-bold text-white">
                                                ₹{Number(subscription.plan.price).toLocaleString()}
                                            </p>
                                            <p className="text-sm text-gray-400">per month</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Subscription Details */}
                            <div className="bg-gray-800/30 border border-gray-700/50 rounded-xl p-6">
                                <div className="flex items-center gap-2 mb-4">
                                    <i className="ri-info-line text-red-400 text-xl"></i>
                                    <h3 className="text-lg font-semibold text-white">Subscription Details</h3>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div className="space-y-3 p-4 rounded-lg bg-gray-800/40 border border-gray-700/30">
                                        <div className="flex items-center text-sm text-gray-400">
                                            <i className="ri-check-line mr-2"></i>
                                            Status
                                        </div>
                                        <p className="font-semibold text-lg text-white">
                                            {subscription.status}
                                        </p>
                                    </div>

                                    {subscription.trialEndDate && (
                                        <div className="space-y-3 p-4 rounded-lg bg-gray-800/40 border border-gray-700/30">
                                            <div className="flex items-center text-sm text-gray-400">
                                                <i className="ri-time-line mr-2"></i>
                                                Trial Ends
                                            </div>
                                            <div>
                                                <p className={`font-semibold text-lg ${isTrialExpiringSoon ? 'text-orange-400' : 'text-white'}`}>
                                                    {format(new Date(subscription.trialEndDate), "MMM dd, yyyy")}
                                                </p>
                                                {subscription.trialStatus === "ACTIVE" && (
                                                    <p className={`text-sm ${isTrialExpiringSoon ? 'text-orange-400' : 'text-blue-400'}`}>
                                                        {trialRemainingDays} day{trialRemainingDays === 1 ? '' : 's'} left
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    <div className="space-y-3 p-4 rounded-lg bg-gray-800/40 border border-gray-700/30">
                                        <div className="flex items-center text-sm text-gray-400">
                                            <i className="ri-building-line mr-2"></i>
                                            Gym Limit
                                        </div>
                                        <p className="font-semibold text-lg text-white">
                                            {subscription.plan.gymLimit === -1 ? 'Unlimited' : subscription.plan.gymLimit}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Quick Actions */}
                            <div className="bg-gray-800/30 border border-gray-700/50 rounded-xl p-6">
                                <div className="flex items-center gap-2 mb-4">
                                    <i className="ri-rocket-line text-red-400 text-xl"></i>
                                    <h3 className="text-lg font-semibold text-white">Quick Actions</h3>
                                </div>
                                <p className="text-gray-400 text-sm mb-6">Common tasks and shortcuts for managing your subscription</p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                    {/* Only show Pay Now button if subscription needs payment */}
                                    {(subscription?.trialStatus === "EXPIRED" ||
                                        (subscription?.trialStatus === "ACTIVE" && (!billingHistory?.invoices || billingHistory.invoices.length === 0))) && (
                                            <button
                                                onClick={handleDirectPayment}
                                                className="h-auto flex-col p-6 bg-gray-800/40 hover:bg-gray-700/50 border border-gray-700/30 hover:border-red-500/30 rounded-lg transition-all duration-200 flex items-center justify-center text-center group"
                                            >
                                                <div className="w-12 h-12 bg-red-500/20 group-hover:bg-red-500/30 rounded-xl flex items-center justify-center mb-3 transition-colors">
                                                    <i className="ri-money-dollar-circle-line text-red-400 text-xl"></i>
                                                </div>
                                                <span className="font-medium text-white">
                                                    {subscription?.trialStatus === "EXPIRED" ? "Activate Now" : "Pay Now"}
                                                </span>
                                                <span className="text-xs text-gray-400 mt-1">
                                                    {subscription?.trialStatus === "EXPIRED" ? "Activate subscription" : "Make payment"}
                                                </span>
                                            </button>
                                        )}
                                    <button
                                        onClick={handleAutopaySetup}
                                        className="h-auto flex-col p-6 bg-gray-800/40 hover:bg-gray-700/50 border border-gray-700/30 hover:border-red-500/30 rounded-lg transition-all duration-200 flex items-center justify-center text-center group"
                                    >
                                        <div className="w-12 h-12 bg-red-500/20 group-hover:bg-red-500/30 rounded-xl flex items-center justify-center mb-3 transition-colors">
                                            <i className="ri-bank-line text-red-400 text-xl"></i>
                                        </div>
                                        <span className="font-medium text-white">Setup Auto-Renewal</span>
                                        <span className="text-xs text-gray-400 mt-1">For subscription payments (₹{subscription?.plan?.price || 'N/A'}/month)</span>
                                    </button>
                                    <button
                                        onClick={() => setSelectedTab("billing")}
                                        className="h-auto flex-col p-6 bg-gray-800/40 hover:bg-gray-700/50 border border-gray-700/30 hover:border-red-500/30 rounded-lg transition-all duration-200 flex items-center justify-center text-center group"
                                    >
                                        <div className="w-12 h-12 bg-red-500/20 group-hover:bg-red-500/30 rounded-xl flex items-center justify-center mb-3 transition-colors">
                                            <i className="ri-download-line text-red-400 text-xl"></i>
                                        </div>
                                        <span className="font-medium text-white">Download Bills</span>
                                        <span className="text-xs text-gray-400 mt-1">Invoice history</span>
                                    </button>
                                    <Link
                                        href="/#pricing"
                                        className="h-auto flex-col p-6 bg-gray-800/40 hover:bg-gray-700/50 border border-gray-700/30 hover:border-red-500/30 rounded-lg transition-all duration-200 flex items-center justify-center text-center group"
                                    >
                                        <div className="w-12 h-12 bg-red-500/20 group-hover:bg-red-500/30 rounded-xl flex items-center justify-center mb-3 transition-colors">
                                            <i className="ri-arrow-up-line text-red-400 text-xl"></i>
                                        </div>
                                        <span className="font-medium text-white">Upgrade Plan</span>
                                        <span className="text-xs text-gray-400 mt-1">View pricing</span>
                                    </Link>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Gyms Tab */}
                    {selectedTab === "gyms" && (
                        <div className="space-y-6">
                            {/* Gym Limit Status */}
                            <div className="bg-gray-800/30 border border-gray-700/50 rounded-xl p-6">
                                <div className="flex items-center gap-2 mb-4">
                                    <i className="ri-building-line text-red-400 text-xl"></i>
                                    <h3 className="text-lg font-semibold text-white">Gym Management</h3>
                                </div>
                                <p className="text-gray-400 text-sm mb-6">Manage your gyms under this subscription</p>

                                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 border border-gray-700/30 rounded-lg bg-gray-800/20">
                                    <div className="flex items-center space-x-4">
                                        <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center">
                                            <i className="ri-group-line text-red-400 text-xl"></i>
                                        </div>
                                        <div>
                                            <p className="font-semibold text-lg text-white">Gym Usage</p>
                                            <p className="text-sm text-gray-400">
                                                {currentGymCount} of {gymLimit === -1 ? 'unlimited' : gymLimit} gyms used
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                        {isAtGymLimit ? (
                                            <span className="px-3 py-1 bg-red-500/20 text-red-300 text-sm rounded-full border border-red-500/30">Limit Reached</span>
                                        ) : (
                                            <span className="px-3 py-1 bg-green-500/20 text-green-300 text-sm rounded-full border border-green-500/30">
                                                {gymLimit === -1 ? 'Unlimited' : `${gymLimit - currentGymCount} remaining`}
                                            </span>
                                        )}
                                        <div className="text-right">
                                            <p className="text-2xl font-bold text-white">{currentGymCount}</p>
                                            <p className="text-xs text-gray-400">Active Gyms</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Gym List */}
                                {gyms.length > 0 ? (
                                    <div className="space-y-4 mt-6">
                                        <div className="flex items-center justify-between">
                                            <h4 className="font-semibold text-lg text-white">Your Gyms</h4>
                                            {!isAtGymLimit && (
                                                <Link
                                                    href="/gym/register"
                                                    className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition-all duration-200 flex items-center gap-2"
                                                >
                                                    <i className="ri-add-line"></i>
                                                    Add Gym
                                                </Link>
                                            )}
                                        </div>
                                        <div className="grid gap-3">
                                            {gyms.map((gym: any) => (
                                                <div
                                                    key={gym.id}
                                                    className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 border border-gray-700/30 rounded-lg bg-gray-800/20 hover:bg-gray-700/30 hover:border-red-500/30 transition-all duration-200"
                                                >
                                                    <div className="flex items-center space-x-4">
                                                        <div className="w-10 h-10 bg-red-500/20 rounded-xl flex items-center justify-center">
                                                            <i className="ri-building-line text-red-400"></i>
                                                        </div>
                                                        <div>
                                                            <p className="font-semibold text-white">{gym.name}</p>
                                                            <p className="text-sm text-gray-400">
                                                                {gym.address || 'No address provided'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center space-x-3">
                                                        {getGymStatusBadge(gym.status)}
                                                        <Link
                                                            href={`/${gym.id}/admin/dashboard`}
                                                            className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2"
                                                        >
                                                            <i className="ri-external-link-line"></i>
                                                            Manage
                                                        </Link>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center py-12 mt-6">
                                        <div className="w-16 h-16 bg-gray-800/50 rounded-xl flex items-center justify-center mx-auto mb-4">
                                            <i className="ri-building-line text-gray-400 text-2xl"></i>
                                        </div>
                                        <h4 className="font-semibold text-lg mb-2 text-white">No gyms registered yet</h4>
                                        <p className="text-gray-400 mb-6">Get started by registering your first gym</p>
                                        <Link
                                            href="/gym/register"
                                            className="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2 w-fit mx-auto"
                                        >
                                            <i className="ri-add-line"></i>
                                            Register Your First Gym
                                        </Link>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}



                    {/* Billing Tab */}
                    {selectedTab === "billing" && (
                        <div className="bg-gray-800/30 border border-gray-700/50 rounded-xl p-6">
                            <div className="flex items-center gap-2 mb-4">
                                <i className="ri-file-list-3-line text-red-400 text-xl"></i>
                                <h3 className="text-lg font-semibold text-white">Billing History</h3>
                            </div>
                            <p className="text-gray-400 text-sm mb-6">Your recent payments and invoices</p>

                            {billingLoading ? (
                                <div className="space-y-4">
                                    {[...Array(3)].map((_, i) => (
                                        <div key={i} className="h-20 bg-gray-800/50 animate-pulse rounded-lg" />
                                    ))}
                                </div>
                            ) : billingHistory?.invoices && billingHistory.invoices.length > 0 ? (
                                <div className="space-y-4">
                                    {billingHistory.invoices.map((invoice: any) => (
                                        <div
                                            key={invoice.id}
                                            className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 border border-gray-700/30 rounded-lg bg-gray-800/20 hover:bg-gray-700/30 hover:border-red-500/30 transition-all duration-200"
                                        >
                                            <div className="flex items-center space-x-4">
                                                <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
                                                    <i className="ri-check-line text-green-400 text-xl"></i>
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-lg text-white">
                                                        {invoice.description || "Platform Subscription"}
                                                    </p>
                                                    <p className="text-sm text-gray-400">
                                                        {format(new Date(invoice.createdAt), "MMM dd, yyyy 'at' h:mm a")}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                                                <div className="text-right">
                                                    <p className="font-bold text-xl text-white">
                                                        ₹{Number(invoice.totalAmount).toLocaleString()}
                                                    </p>
                                                    <span className="px-3 py-1 bg-green-500/20 text-green-300 text-sm rounded-full border border-green-500/30 mt-1 inline-block">
                                                        {invoice.status}
                                                    </span>
                                                </div>
                                                <button
                                                    onClick={() => handleDownloadInvoice(invoice.id)}
                                                    className="px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2"
                                                >
                                                    <i className="ri-download-line"></i>
                                                    Download
                                                </button>
                                            </div>
                                        </div>
                                    ))}

                                    {billingHistory.invoices.length === 10 && (
                                        <div className="text-center pt-6">
                                            <button className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-all duration-200 flex items-center gap-2 mx-auto">
                                                <i className="ri-external-link-line"></i>
                                                View All Invoices
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="text-center py-12">
                                    <div className="w-16 h-16 bg-gray-800/50 rounded-xl flex items-center justify-center mx-auto mb-4">
                                        <i className="ri-file-list-3-line text-gray-400 text-2xl"></i>
                                    </div>
                                    <h4 className="font-semibold text-lg mb-2 text-white">No billing history available</h4>
                                    <p className="text-gray-400">Your payment history will appear here</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Direct Payment Modal */}
            <Dialog open={showDirectPayment} onOpenChange={setShowDirectPayment}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-gray-900 border-gray-800">
                    <DialogHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <DialogTitle className="text-white">Complete Payment</DialogTitle>
                                <DialogDescription className="text-gray-400">
                                    {subscription?.trialStatus === "ACTIVE"
                                        ? "Convert your trial to an active subscription"
                                        : "Activate your subscription"
                                    }
                                </DialogDescription>
                            </div>
                            <button
                                onClick={() => setShowDirectPayment(false)}
                                className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
                            >
                                <i className="ri-close-fill text-gray-400 text-xl"></i>
                            </button>
                        </div>
                    </DialogHeader>

                    {subscription && (
                        <RazorpayPaymentForm
                            subscriptionId={subscription.id}
                            planName={subscription.plan.name}
                            amount={Number(subscription.plan.price)}
                            onSuccess={handlePaymentSuccess}
                            onError={handlePaymentError}
                        />
                    )}
                </DialogContent>
            </Dialog>

            {/* Auto-Renewal Setup Modal */}
            <Dialog open={showAutopayModal} onOpenChange={setShowAutopayModal}>
                <DialogContent className="max-w-2xl bg-gray-900 border-gray-800">
                    <DialogHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <DialogTitle className="text-white flex items-center gap-2">
                                    <i className="ri-bank-line text-red-400"></i>
                                    Manage Auto-Renewal
                                </DialogTitle>
                                <DialogDescription className="text-gray-400">
                                    Payment methods for automatic subscription renewals (₹{subscription?.plan?.price || 'N/A'}/month)
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    <div className="mt-4 space-y-4">
                        {paymentMethods && paymentMethods.length > 0 ? (
                            <div className="space-y-3">
                                {paymentMethods.map((method: any) => (
                                    <div key={method.id} className="flex items-center justify-between p-4 border border-gray-700 rounded-lg bg-gray-800/30">
                                        <div className="flex items-center space-x-3">
                                            <div className="w-10 h-10 bg-red-500/20 rounded-xl flex items-center justify-center">
                                                <i className="ri-bank-line text-red-400"></i>
                                            </div>
                                            <div>
                                                <p className="font-medium text-white">
                                                    {method.nickname || `${method.cardNetwork} •••• ${method.lastFourDigits}`}
                                                </p>
                                                <p className="text-sm text-gray-400">
                                                    {method.isDefault ? "Default payment method" : "Available for auto-renewal"}
                                                </p>
                                            </div>
                                        </div>
                                        {method.isDefault && (
                                            <span className="px-3 py-1 bg-green-500/20 text-green-300 text-sm rounded-full border border-green-500/30">
                                                Active
                                            </span>
                                        )}
                                    </div>
                                ))}
                                <button
                                    onClick={handleAddPaymentMethodDirect}
                                    className="w-full p-4 border-2 border-dashed border-gray-600 rounded-lg text-gray-400 hover:text-white hover:border-red-500/50 transition-all duration-200 flex items-center justify-center gap-2"
                                >
                                    <i className="ri-add-line"></i>
                                    Add Another Payment Method
                                </button>
                            </div>
                        ) : (
                            <div className="text-center py-8">
                                <div className="w-16 h-16 bg-gray-800/50 rounded-xl flex items-center justify-center mx-auto mb-4">
                                    <i className="ri-bank-line text-gray-400 text-2xl"></i>
                                </div>
                                <h4 className="font-semibold text-lg mb-2 text-white">No payment methods</h4>
                                <p className="text-gray-400 mb-6">Add a payment method to enable auto-renewal</p>
                                <button
                                    onClick={handleAddPaymentMethodDirect}
                                    className="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2 mx-auto"
                                >
                                    <i className="ri-add-line"></i>
                                    Add Payment Method
                                </button>
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
