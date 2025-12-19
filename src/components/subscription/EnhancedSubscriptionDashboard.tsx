"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
    Users
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

interface EnhancedSubscriptionDashboardProps {
    className?: string;
}

export function EnhancedSubscriptionDashboard({ className }: EnhancedSubscriptionDashboardProps) {
    const [isRefreshing, setIsRefreshing] = useState(false);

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
            await Promise.all([refetchSubscription(), refetchBilling(), refetchMultiGym()]);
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
            case "PENDING":
                return <Badge variant="secondary">Pending </Badge>;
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
                    <Button asChild>
                        <Link href="/#pricing">View Plans</Link>
                    </Button>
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
                    {/* Trial Status Alert - Prominent Display */}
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
                                        <Button size="sm" asChild>
                                            <Link href="/#pricing">
                                                <CreditCard className="h-4 w-4 mr-2" />
                                                Upgrade Now
                                            </Link>
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Current Plan */}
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

                    {/* Subscription Details */}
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

                    {/* Plan Features */}
                    <div>
                        <h4 className="font-medium mb-2">Plan Features</h4>
                        <div className="text-sm text-muted-foreground">
                            <p>• Up to {subscription.plan.gymLimit === -1 ? 'Unlimited' : subscription.plan.gymLimit} gyms</p>
                            {subscription.trialStatus === "ACTIVE" && (
                                <p>• Free trial active</p>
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

            {/* Multi-Gym Management */}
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
                    {/* Gym Limit Status */}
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

                    {/* Registration Status Breakdown */}
                    {currentGymCount > 0 && (
                        <div className="p-4 border rounded-lg">
                            <h4 className="font-medium mb-3 flex items-center gap-2">
                                <TrendingUp className="h-4 w-4" />
                                Registration Status Breakdown
                            </h4>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                {Object.entries(gymStatusBreakdown).map(([status, count]) => (
                                    <div key={status} className="text-center p-2 bg-muted/30 rounded">
                                        <div className="text-lg font-semibold">{count}</div>
                                        <div className="text-xs text-muted-foreground">
                                            {status.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Approaching Limit Warning */}
                    {!isAtGymLimit && gymLimit !== -1 && currentGymCount >= gymLimit * 0.8 && (
                        <div className="p-4 border border-yellow-200 bg-yellow-50 rounded-lg">
                            <div className="flex items-start space-x-3">
                                <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                                <div className="flex-1">
                                    <h4 className="font-medium text-yellow-800">Approaching Gym Limit</h4>
                                    <p className="text-sm text-yellow-700 mt-1">
                                        You're using {currentGymCount} of {gymLimit} available gyms.
                                        Consider upgrading your plan to register more gyms.
                                    </p>
                                    <Button variant="outline" size="sm" className="mt-3" asChild>
                                        <Link href="/#pricing">
                                            <TrendingUp className="h-4 w-4 mr-2" />
                                            View Upgrade Options
                                        </Link>
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}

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

                    {/* Gym Limit Warning/Actions */}
                    {isAtGymLimit && (
                        <div className="p-4 border border-orange-200 bg-orange-50 rounded-lg">
                            <div className="flex items-start space-x-3">
                                <AlertCircle className="h-5 w-5 text-orange-600 mt-0.5" />
                                <div className="flex-1">
                                    <h4 className="font-medium text-orange-800">Gym Limit Reached</h4>
                                    <p className="text-sm text-orange-700 mt-1">
                                        You've reached the maximum number of gyms for your current plan.
                                        Upgrade your plan to register more gyms.
                                    </p>
                                    <Button variant="outline" size="sm" className="mt-3" asChild>
                                        <Link href="/#pricing">
                                            <TrendingUp className="h-4 w-4 mr-2" />
                                            Upgrade Plan
                                        </Link>
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Add New Gym Button */}
                    {!isAtGymLimit && gyms.length > 0 && (
                        <div className="pt-4 border-t">
                            <Button variant="outline" asChild>
                                <Link href="/gym/register">
                                    <Plus className="h-4 w-4 mr-2" />
                                    Register Another Gym
                                </Link>
                            </Button>
                        </div>
                    )}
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
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleDownloadInvoice(invoice.id)}
                                            >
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
        </div>
    );
}
