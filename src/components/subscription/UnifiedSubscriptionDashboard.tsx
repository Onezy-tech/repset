"use client";

import { PaymentMethodManager } from "@/components/payment/PaymentMethodManager";
import { RazorpayPaymentForm } from "@/components/payment/RazorpayPaymentForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/trpc";
import { format } from "date-fns";
import {
    AlertCircle,
    Building2,
    CheckCircle,
    Clock,
    CreditCard,
    Download,
    ExternalLink,
    Plus,
    RefreshCw,
    Settings,
    TrendingUp,
    Users,
    X,
    Zap
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

interface UnifiedSubscriptionDashboardProps {
    className?: string;
}

export function UnifiedSubscriptionDashboard({ className }: UnifiedSubscriptionDashboardProps) {
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [showDirectPayment, setShowDirectPayment] = useState(false);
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

    const cancelSubscriptionMutation = api.platform.subscription.cancelSubscription.useMutation();

    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            await Promise.all([refetchSubscription(), refetchBilling(), refetchMultiGym()]);
            toast.success("Dashboard refreshed");
        } catch (error) {
            toast.error("Failed to refresh dashboard");
        } finally {
            setIsRefreshing(false);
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
            return <Badge variant="secondary" className="bg-blue-100 text-blue-800">Trial Active</Badge>;
        }
        if (trialStatus === "EXPIRING_SOON") {
            return <Badge variant="destructive" className="bg-orange-100 text-orange-800">Trial Expiring</Badge>;
        }

        switch (status) {
            case "ACTIVE":
                return <Badge variant="default" className="bg-green-100 text-green-800">Active</Badge>;
            case "CANCELLED":
                return <Badge variant="destructive">Cancelled</Badge>;
            case "EXPIRED":
                return <Badge variant="secondary">Expired</Badge>;
            case "PENDING":
                return <Badge variant="secondary">Pending</Badge>;
            default:
                return <Badge variant="secondary">{status}</Badge>;
        }
    };

    const getStatusIcon = (status: string, trialStatus?: string) => {
        if (trialStatus === "ACTIVE") {
            return <Clock className="h-4 w-4 text-blue-600" />;
        }
        if (trialStatus === "EXPIRING_SOON") {
            return <AlertCircle className="h-4 w-4 text-orange-600" />;
        }

        switch (status) {
            case "ACTIVE":
                return <CheckCircle className="h-4 w-4 text-green-600" />;
            case "CANCELLED":
            case "EXPIRED":
                return <AlertCircle className="h-4 w-4 text-red-600" />;
            default:
                return <Clock className="h-4 w-4 text-gray-600" />;
        }
    };

    const getGymStatusBadge = (status: string) => {
        switch (status) {
            case "ACTIVE":
                return <Badge variant="default" className="bg-green-100 text-green-800">Active</Badge>;
            case "ON_TRIAL":
                return <Badge variant="secondary" className="bg-blue-100 text-blue-800">On Trial</Badge>;
            case "EXPIRED":
                return <Badge variant="destructive">Expired</Badge>;
            case "SUSPENDED":
                return <Badge variant="destructive" className="bg-orange-100 text-orange-800">Suspended</Badge>;
            case "PENDING_APPROVAL":
                return <Badge variant="secondary">Pending Approval</Badge>;
            default:
                return <Badge variant="secondary">{status}</Badge>;
        }
    };

    if (subscriptionLoading || multiGymLoading) {
        return (
            <div className="space-y-6">
                <div className="h-48 bg-muted animate-pulse rounded-lg" />
                <div className="h-64 bg-muted animate-pulse rounded-lg" />
                <div className="h-48 bg-muted animate-pulse rounded-lg" />
            </div>
        );
    }

    if (!multiGymData?.data?.subscription) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>No Active Subscription</CardTitle>
                    <CardDescription>
                        You don't have an active subscription. Choose a plan to get started with your gym management platform.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex gap-2">
                        <Button asChild>
                            <Link href="/pricing">View Plans</Link>
                        </Button>
                        <Button variant="outline" onClick={handleDirectPayment}>
                            <Zap className="h-4 w-4 mr-2" />
                            Start Trial Now
                        </Button>
                    </div>
                </CardContent>
            </Card>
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

    // Calculate gym status breakdown
    const gymStatusBreakdown = gyms.reduce((acc: Record<string, number>, gym: any) => {
        acc[gym.status] = (acc[gym.status] || 0) + 1;
        return acc;
    }, {});

    return (
        <div className={`space-y-6 ${className}`}>
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                <div>
                    <h1 className="text-3xl font-bold">Subscription Management</h1>
                    <p className="text-muted-foreground">
                        Manage your subscription, payments, and gym network all in one place
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                    >
                        <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>
                </div>
            </div>

            {/* Trial Status Alert - Prominent Display with Direct Payment */}
            {subscription?.trialStatus === "ACTIVE" && (
                <div className={`p-4 border rounded-lg ${isTrialExpiringSoon ? 'border-orange-200 bg-orange-50' : 'border-blue-200 bg-blue-50'}`}>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                            <Clock className={`h-6 w-6 ${isTrialExpiringSoon ? 'text-orange-600' : 'text-blue-600'}`} />
                            <div>
                                <h3 className={`font-semibold text-lg ${isTrialExpiringSoon ? 'text-orange-800' : 'text-blue-800'}`}>
                                    Trial Period Active
                                </h3>
                                <p className={`text-sm ${isTrialExpiringSoon ? 'text-orange-700' : 'text-blue-700'}`}>
                                    {trialRemainingDays > 0
                                        ? `${trialRemainingDays} day${trialRemainingDays === 1 ? '' : 's'} remaining`
                                        : 'Trial expires today'
                                    }
                                </p>
                            </div>
                        </div>
                        <div className="text-right">
                            {isTrialExpiringSoon && (
                                <Badge variant="destructive" className="bg-orange-100 text-orange-800 mb-2">
                                    Expiring Soon
                                </Badge>
                            )}
                            <div className="space-x-2">
                                <Button size="sm" onClick={handleDirectPayment}>
                                    <Zap className="h-4 w-4 mr-2" />
                                    Pay Now
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Trial Expired Alert with Direct Payment */}
            {subscription?.trialStatus === "EXPIRED" && (
                <div className="p-4 border border-red-200 bg-red-50 rounded-lg">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                            <AlertCircle className="h-6 w-6 text-red-600" />
                            <div>
                                <h3 className="font-semibold text-lg text-red-800">
                                    Trial Expired
                                </h3>
                                <p className="text-sm text-red-700">
                                    Your trial has ended. Activate your subscription to continue using all features.
                                </p>
                            </div>
                        </div>
                        <div className="text-right">
                            <Button size="sm" onClick={handleDirectPayment}>
                                <Zap className="h-4 w-4 mr-2" />
                                Activate Now
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Main Content Tabs */}
            <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
                <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="gyms">Gyms</TabsTrigger>
                    <TabsTrigger value="payments">Payments</TabsTrigger>
                    <TabsTrigger value="billing">Billing</TabsTrigger>
                </TabsList>

                {/* Overview Tab */}
                <TabsContent value="overview" className="space-y-6">
                    {/* Current Plan */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Current Plan</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center justify-between p-4 border rounded-lg">
                                <div className="flex items-center space-x-4">
                                    {getStatusIcon(subscription.status, subscription.trialStatus)}
                                    <div>
                                        <h3 className="font-semibold text-lg">{subscription.plan.name}</h3>
                                        <p className="text-sm text-muted-foreground">
                                            Platform subscription plan
                                        </p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    {getStatusBadge(subscription.status, subscription.trialStatus)}
                                    <p className="text-2xl font-bold mt-1">
                                        ₹{Number(subscription.plan.price).toLocaleString()}
                                        <span className="text-sm font-normal text-muted-foreground">
                                            /month
                                        </span>
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Subscription Details */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Subscription Details</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="space-y-2">
                                    <div className="flex items-center text-sm text-muted-foreground">
                                        <CheckCircle className="h-4 w-4 mr-2" />
                                        Status
                                    </div>
                                    <p className="font-medium">
                                        {subscription.status}
                                    </p>
                                </div>

                                {subscription.trialEndDate && (
                                    <div className="space-y-2">
                                        <div className="flex items-center text-sm text-muted-foreground">
                                            <Clock className="h-4 w-4 mr-2" />
                                            Trial Ends
                                        </div>
                                        <p className={`font-medium ${isTrialExpiringSoon ? 'text-orange-600' : ''}`}>
                                            {format(new Date(subscription.trialEndDate), "MMM dd, yyyy")}
                                            {subscription.trialStatus === "ACTIVE" && (
                                                <span className={`text-xs block ${isTrialExpiringSoon ? 'text-orange-600' : 'text-blue-600'}`}>
                                                    {trialRemainingDays} day{trialRemainingDays === 1 ? '' : 's'} left
                                                </span>
                                            )}
                                        </p>
                                    </div>
                                )}

                                <div className="space-y-2">
                                    <div className="flex items-center text-sm text-muted-foreground">
                                        <Building2 className="h-4 w-4 mr-2" />
                                        Gym Limit
                                    </div>
                                    <p className="font-medium">
                                        {subscription.plan.gymLimit === -1 ? 'Unlimited' : subscription.plan.gymLimit}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Quick Actions */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Quick Actions</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                <Button variant="outline" onClick={handleDirectPayment} className="h-auto flex-col p-4">
                                    <Zap className="h-6 w-6 mb-2" />
                                    <span className="text-sm">Pay Now</span>
                                </Button>
                                <Button variant="outline" onClick={() => setSelectedTab("payments")} className="h-auto flex-col p-4">
                                    <CreditCard className="h-6 w-6 mb-2" />
                                    <span className="text-sm">Manage Cards</span>
                                </Button>
                                <Button variant="outline" onClick={() => setSelectedTab("billing")} className="h-auto flex-col p-4">
                                    <Download className="h-6 w-6 mb-2" />
                                    <span className="text-sm">Download Bills</span>
                                </Button>
                                <Button variant="outline" asChild className="h-auto flex-col p-4">
                                    <Link href="/pricing">
                                        <TrendingUp className="h-6 w-6 mb-2" />
                                        <span className="text-sm">Upgrade Plan</span>
                                    </Link>
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Gyms Tab */}
                <TabsContent value="gyms" className="space-y-6">
                    {/* Gym Limit Status */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Building2 className="h-5 w-5" />
                                Gym Management
                            </CardTitle>
                            <CardDescription>
                                Manage your gyms under this subscription
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
                                <div className="flex items-center space-x-4">
                                    <Users className="h-5 w-5 text-muted-foreground" />
                                    <div>
                                        <p className="font-medium">Gym Usage</p>
                                        <p className="text-sm text-muted-foreground">
                                            {currentGymCount} of {gymLimit === -1 ? 'unlimited' : gymLimit} gyms used
                                        </p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    {isAtGymLimit ? (
                                        <Badge variant="destructive">Limit Reached</Badge>
                                    ) : (
                                        <Badge variant="secondary">
                                            {gymLimit === -1 ? 'Unlimited' : `${gymLimit - currentGymCount} remaining`}
                                        </Badge>
                                    )}
                                </div>
                            </div>

                            {/* Gym List */}
                            {gyms.length > 0 ? (
                                <div className="space-y-3">
                                    <h4 className="font-medium">Your Gyms</h4>
                                    {gyms.map((gym: any) => (
                                        <div
                                            key={gym.id}
                                            className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                                        >
                                            <div className="flex items-center space-x-3">
                                                <Building2 className="h-4 w-4 text-muted-foreground" />
                                                <div>
                                                    <p className="font-medium">{gym.name}</p>
                                                    <p className="text-sm text-muted-foreground">
                                                        {gym.address || 'No address provided'}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                {getGymStatusBadge(gym.status)}
                                                <Button variant="ghost" size="sm" asChild>
                                                    <Link href={`/${gym.id}/admin/dashboard`}>
                                                        <ExternalLink className="h-4 w-4" />
                                                    </Link>
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8">
                                    <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                                    <p className="text-muted-foreground mb-4">No gyms registered yet</p>
                                    <Button asChild>
                                        <Link href="/gym/register">
                                            <Plus className="h-4 w-4 mr-2" />
                                            Register Your First Gym
                                        </Link>
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Payments Tab */}
                <TabsContent value="payments" className="space-y-6">
                    <PaymentMethodManager />
                </TabsContent>

                {/* Billing Tab */}
                <TabsContent value="billing" className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Billing History</CardTitle>
                            <CardDescription>
                                Your recent payments and invoices
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {billingLoading ? (
                                <div className="space-y-3">
                                    {[...Array(3)].map((_, i) => (
                                        <div key={i} className="h-16 bg-muted animate-pulse rounded" />
                                    ))}
                                </div>
                            ) : billingHistory?.invoices && billingHistory.invoices.length > 0 ? (
                                <div className="space-y-4">
                                    {billingHistory.invoices.map((invoice: any) => (
                                        <div
                                            key={invoice.id}
                                            className="flex items-center justify-between p-4 border rounded-lg"
                                        >
                                            <div className="flex items-center space-x-4">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100">
                                                    <CheckCircle className="h-5 w-5 text-green-600" />
                                                </div>
                                                <div>
                                                    <p className="font-medium">
                                                        {invoice.description || "Platform Subscription"}
                                                    </p>
                                                    <p className="text-sm text-muted-foreground">
                                                        {format(new Date(invoice.createdAt), "MMM dd, yyyy 'at' h:mm a")}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="font-semibold">
                                                    ₹{Number(invoice.totalAmount).toLocaleString()}
                                                </p>
                                                <div className="flex items-center space-x-2">
                                                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                                                        {invoice.status}
                                                    </Badge>
                                                    <Button variant="ghost" size="sm">
                                                        <Download className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}

                                    {billingHistory.invoices.length === 10 && (
                                        <div className="text-center pt-4">
                                            <Button variant="outline" size="sm">
                                                <ExternalLink className="h-4 w-4 mr-2" />
                                                View All Invoices
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="text-center py-8">
                                    <CreditCard className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                                    <p className="text-muted-foreground">No billing history available</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            {/* Direct Payment Modal */}
            <Dialog open={showDirectPayment} onOpenChange={setShowDirectPayment}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <DialogTitle>Complete Payment</DialogTitle>
                                <DialogDescription>
                                    {subscription?.trialStatus === "ACTIVE" 
                                        ? "Convert your trial to an active subscription"
                                        : "Activate your subscription"
                                    }
                                </DialogDescription>
                            </div>
                            <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => setShowDirectPayment(false)}
                            >
                                <X className="h-4 w-4" />
                            </Button>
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
        </div>
    );
}