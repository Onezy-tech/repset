"use client";

import { PaymentMethodSkeleton, SubscriptionDashboardSkeleton } from "@/components/subscription/SubscriptionLoadingStates";
import ThemedSubscriptionWrapper from "@/components/subscription/ThemedSubscriptionWrapper";
import { UnifiedSubscriptionDashboard } from "@/components/subscription/UnifiedSubscriptionDashboard";
import { BreadcrumbItem } from "@/components/ui/SubscriptionBreadcrumb";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { api } from "@/trpc";
import { AlertCircle, CreditCard, RefreshCw, Settings } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

export default function ManageSubscriptionPage() {
    const [isRefreshing, setIsRefreshing] = useState(false);

    // Check subscription status to determine loading and error states
    const {
        data: subscriptionData,
        isLoading: subscriptionLoading,
        error: subscriptionError,
        refetch: refetchSubscription
    } = api.platform.subscription.getMy.useQuery();

    const {
        data: multiGymData,
        isLoading: multiGymLoading,
        error: multiGymError,
        refetch: refetchMultiGym
    } = api.platform.subscription.getMultiGymStatus.useQuery();

    // Define breadcrumbs for the manage page
    const breadcrumbs: BreadcrumbItem[] = [
        {
            label: "Subscription",
            href: "/subscription/dashboard"
        },
        {
            label: "Manage",
            current: true
        }
    ];

    // Handle refresh functionality
    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            await Promise.all([refetchSubscription(), refetchMultiGym()]);
            toast.success("Subscription data refreshed successfully");
        } catch (error) {
            toast.error("Failed to refresh subscription data");
        } finally {
            setIsRefreshing(false);
        }
    };

    // Header actions for the manage page
    const headerActions = (
        <>
            <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={isRefreshing}
            >
                <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
            </Button>
            <Button variant="outline" size="sm" asChild>
                <Link href="/subscription/payment">
                    <CreditCard className="h-4 w-4 mr-2" />
                    Payment
                </Link>
            </Button>
        </>
    );

    // Loading state
    if (subscriptionLoading || multiGymLoading) {
        return (
            <ThemedSubscriptionWrapper
                title="Manage Subscription"
                description="Update your subscription plan, manage payment methods, and oversee your gym network"
                breadcrumbs={breadcrumbs}
            >
                <div className="space-y-8">
                    <SubscriptionDashboardSkeleton />
                    <Separator />
                    <PaymentMethodSkeleton />
                </div>
            </ThemedSubscriptionWrapper>
        );
    }

    // Error state
    if (subscriptionError || multiGymError) {
        const error = subscriptionError || multiGymError;
        return (
            <ThemedSubscriptionWrapper
                title="Manage Subscription"
                description="Update your subscription plan, manage payment methods, and oversee your gym network"
                breadcrumbs={breadcrumbs}
                headerActions={headerActions}
            >
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-destructive">
                            <AlertCircle className="h-5 w-5" />
                            Error Loading Subscription Data
                        </CardTitle>
                        <CardDescription>
                            We encountered an issue while loading your subscription information.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                            <p className="text-sm text-destructive">
                                {error?.message || "An unexpected error occurred"}
                            </p>
                        </div>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                onClick={handleRefresh}
                                disabled={isRefreshing}
                            >
                                <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                                Try Again
                            </Button>
                            <Button variant="outline" asChild>
                                <Link href="/subscription/dashboard">
                                    <Settings className="h-4 w-4 mr-2" />
                                    View Dashboard
                                </Link>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </ThemedSubscriptionWrapper>
        );
    }

    // No subscription state
    if (!multiGymData?.data?.subscription) {
        return (
            <ThemedSubscriptionWrapper
                title="Manage Subscription"
                description="Get started with your gym management platform"
                breadcrumbs={breadcrumbs}
            >
                <Card>
                    <CardHeader>
                        <CardTitle>No Active Subscription</CardTitle>
                        <CardDescription>
                            You don't have an active subscription to manage. Choose a plan to get started.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="text-center py-8">
                            <Settings className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                            <p className="text-muted-foreground mb-4">
                                Start managing your gym with our powerful subscription plans
                            </p>
                        </div>
                        <div className="flex gap-2 justify-center">
                            <Button asChild>
                                <Link href="/#pricing">
                                    View Plans
                                </Link>
                            </Button>
                            <Button variant="outline" asChild>
                                <Link href="/subscription/payment">
                                    <CreditCard className="h-4 w-4 mr-2" />
                                    Start Free Trial
                                </Link>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </ThemedSubscriptionWrapper>
        );
    }

    // Success state - render the unified dashboard without wrapper as it has its own header
    return <UnifiedSubscriptionDashboard />;
}