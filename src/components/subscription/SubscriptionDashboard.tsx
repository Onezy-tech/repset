"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/trpc/provider";
import { format } from "date-fns";
import {
    AlertCircle,
    Calendar,
    CheckCircle,
    Clock,
    CreditCard,
    Download,
    ExternalLink,
    RefreshCw,
    Settings,
    TrendingUp
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

interface SubscriptionDashboardProps {
    className?: string;
}

export function SubscriptionDashboard({ className }: SubscriptionDashboardProps) {
    const [isRefreshing, setIsRefreshing] = useState(false);

    const {
        data: subscriptionData,
        isLoading: subscriptionLoading,
        refetch: refetchSubscription
    } = api.platform.subscription.getSubscriptionDetails.useQuery();

    const {
        data: billingHistory,
        isLoading: billingLoading,
        refetch: refetchBilling
    } = api.platform.subscription.getBillingHistory.useQuery({ limit: 10 });

    const cancelSubscriptionMutation = api.platform.subscription.cancelSubscription.useMutation();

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

    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            await Promise.all([refetchSubscription(), refetchBilling()]);
            toast.success("Dashboard refreshed");
        } catch (error) {
            toast.error("Failed to refresh dashboard");
        } finally {
            setIsRefreshing(false);
        }
    };

    const handleCancelSubscription = async () => {
        if (!subscriptionData?.data?.id) return;

        const confirmed = window.confirm(
            "Are you sure you want to cancel your subscription? You'll continue to have access until the end of your current billing period."
        );

        if (!confirmed) return;

        try {
            await cancelSubscriptionMutation.mutateAsync({
                subscriptionId: subscriptionData.data.id,
                cancelAtCycleEnd: true,
            });
            toast.success("Subscription cancelled successfully");
            refetchSubscription();
        } catch (error) {
            toast.error("Failed to cancel subscription");
        }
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

    if (subscriptionLoading) {
        return (
            <div className="space-y-6">
                <div className="h-48 bg-muted animate-pulse rounded-lg" />
                <div className="h-64 bg-muted animate-pulse rounded-lg" />
            </div>
        );
    }

    if (!subscriptionData?.data) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>No Active Subscription</CardTitle>
                    <CardDescription>
                        You don't have an active subscription. Choose a plan to get started.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Button asChild>
                        <Link href="/#pricing">View Plans</Link>
                    </Button>
                </CardContent>
            </Card>
        );
    }

    const subscription = subscriptionData.data;

    return (
        <div className={`space-y-6 ${className}`}>
            {/* Subscription Overview */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <div>
                        <CardTitle className="text-2xl font-bold">Subscription Overview</CardTitle>
                        <CardDescription>
                            Manage your platform subscription and billing
                        </CardDescription>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                    >
                        <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Current Plan */}
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center space-x-4">
                            {getStatusIcon(subscription.status, subscription.trialStatus)}
                            <div>
                                <h3 className="font-semibold text-lg">{subscription.plan.name}</h3>
                                <p className="text-sm text-muted-foreground">
                                    {subscription.plan.description}
                                </p>
                            </div>
                        </div>
                        <div className="text-right">
                            {getStatusBadge(subscription.status, subscription.trialStatus)}
                            <p className="text-2xl font-bold mt-1">
                                ₹{Number(subscription.plan.price).toLocaleString()}
                                <span className="text-sm font-normal text-muted-foreground">
                                    /{subscription.plan.duration} days
                                </span>
                            </p>
                        </div>
                    </div>

                    {/* Subscription Details */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <div className="flex items-center text-sm text-muted-foreground">
                                <Calendar className="h-4 w-4 mr-2" />
                                Start Date
                            </div>
                            <p className="font-medium">
                                {format(new Date(subscription.startDate), "MMM dd, yyyy")}
                            </p>
                        </div>

                        {subscription.trialEndDate && (
                            <div className="space-y-2">
                                <div className="flex items-center text-sm text-muted-foreground">
                                    <Clock className="h-4 w-4 mr-2" />
                                    Trial Ends
                                </div>
                                <p className="font-medium">
                                    {format(new Date(subscription.trialEndDate), "MMM dd, yyyy")}
                                </p>
                            </div>
                        )}

                        {subscription.nextBillingAt && (
                            <div className="space-y-2">
                                <div className="flex items-center text-sm text-muted-foreground">
                                    <CreditCard className="h-4 w-4 mr-2" />
                                    Next Billing
                                </div>
                                <p className="font-medium">
                                    {format(new Date(subscription.nextBillingAt), "MMM dd, yyyy")}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Plan Features */}
                    <div>
                        <h4 className="font-medium mb-2">Plan Features</h4>
                        <div className="text-sm text-muted-foreground">
                            <p>• Up to {subscription.plan.gymLimit === -1 ? 'Unlimited' : subscription.plan.gymLimit} gyms</p>
                            {subscription.plan.trialDuration > 0 && (
                                <p>• {subscription.plan.trialDuration} days free trial</p>
                            )}
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap gap-2 pt-4 border-t">
                        <Button variant="outline" size="sm" asChild>
                            <Link href="/subscription/manage">
                                <Settings className="h-4 w-4 mr-2" />
                                Manage Subscription
                            </Link>
                        </Button>

                        {subscription.status === "ACTIVE" && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleCancelSubscription}
                                disabled={cancelSubscriptionMutation.isPending}
                            >
                                Cancel Subscription
                            </Button>
                        )}

                        <Button variant="outline" size="sm" asChild>
                            <Link href="/#pricing">
                                <TrendingUp className="h-4 w-4 mr-2" />
                                Upgrade Plan
                            </Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Billing History */}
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
                    ) : billingHistory?.data && billingHistory.data.length > 0 ? (
                        <div className="space-y-4">
                            {billingHistory.data.map((payment: any) => (
                                <div
                                    key={payment.id}
                                    className="flex items-center justify-between p-4 border rounded-lg"
                                >
                                    <div className="flex items-center space-x-4">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100">
                                            <CheckCircle className="h-5 w-5 text-green-600" />
                                        </div>
                                        <div>
                                            <p className="font-medium">
                                                {payment.plan?.name || "Platform Subscription"}
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                {format(new Date(payment.createdAt), "MMM dd, yyyy 'at' h:mm a")}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-semibold">
                                            ₹{Number(payment.finalAmount).toLocaleString()}
                                        </p>
                                        <div className="flex items-center space-x-2">
                                            <Badge variant="secondary" className="bg-green-100 text-green-800">
                                                {payment.status}
                                            </Badge>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => payment.invoiceId ? handleDownloadInvoice(payment.invoiceId) : toast.error("Invoice not available")}
                                            >
                                                <Download className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))}

                            {billingHistory.data.length === 10 && (
                                <div className="text-center pt-4">
                                    <Button variant="outline" size="sm">
                                        <ExternalLink className="h-4 w-4 mr-2" />
                                        View All Payments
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
        </div>
    );
}
