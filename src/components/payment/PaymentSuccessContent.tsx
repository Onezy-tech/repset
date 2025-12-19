"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/trpc";
import confetti from "canvas-confetti";
import { CheckCircle, Download, Home, Receipt, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

interface PaymentSuccessContentProps {
    paymentId?: string;
    subscriptionId?: string;
    planName?: string;
    amount?: number;
}

export function PaymentSuccessContent({
    paymentId,
    subscriptionId,
    planName,
    amount,
}: PaymentSuccessContentProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [isRefreshing, setIsRefreshing] = useState(false);

    // Get data from URL params if not provided as props
    const finalPaymentId = paymentId || searchParams?.get("paymentId");
    const finalSubscriptionId = subscriptionId || searchParams?.get("subscriptionId");
    const finalPlanName = planName || searchParams?.get("planName");
    const finalAmount = amount || Number(searchParams?.get("amount") || "0");

    // Fetch fresh subscription data to ensure billing is available
    const {
        data: subscriptionData,
        isLoading: subscriptionLoading,
        refetch: refetchSubscription,
        error: subscriptionError
    } = api.platform.subscription.getMy.useQuery(undefined, {
        refetchOnMount: true,
        refetchOnWindowFocus: false,
        retry: 3,
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000)
    });

    // Check if subscription is properly activated
    const isSubscriptionActive = subscriptionData?.data?.status === "ACTIVE";
    const subscriptionPlan = subscriptionData?.data?.plan;

    // Manual refresh handler for subscription data
    const handleRefreshSubscription = async () => {
        setIsRefreshing(true);
        try {
            await refetchSubscription();
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to refresh subscription data:', error);
        } finally {
            setIsRefreshing(false);
        }
    };

    useEffect(() => {
        // Trigger confetti animation
        const duration = 3000;
        const animationEnd = Date.now() + duration;
        const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

        function randomInRange(min: number, max: number) {
            return Math.random() * (max - min) + min;
        }

        const interval: NodeJS.Timeout = setInterval(() => {
            const timeLeft = animationEnd - Date.now();

            if (timeLeft <= 0) {
                return clearInterval(interval);
            }

            const particleCount = 50 * (timeLeft / duration);

            confetti({
                ...defaults,
                particleCount,
                origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
            });
            confetti({
                ...defaults,
                particleCount,
                origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
            });
        }, 250);

        return () => clearInterval(interval);
    }, []);

    return (
        <div className="flex items-center justify-center p-4">
            <Card className="w-full max-w-md mx-auto border-green-200 bg-green-50/50 dark:bg-green-950/20 dark:border-green-800">
                <CardHeader className="text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
                        <CheckCircle className="h-10 w-10 text-green-600 dark:text-green-400" />
                    </div>
                    <CardTitle className="text-2xl font-bold text-green-800 dark:text-green-200">
                        Payment Successful!
                    </CardTitle>
                    <CardDescription className="text-base text-green-700 dark:text-green-300">
                        Your subscription has been activated successfully
                    </CardDescription>
                </CardHeader>

                <CardContent className="space-y-6">
                    {/* Payment Details */}
                    <div className="rounded-lg border border-green-200 bg-green-50 dark:bg-green-950/30 dark:border-green-800 p-4 space-y-3">
                        <div className="flex justify-between items-center">
                            <h3 className="font-semibold text-green-800 dark:text-green-200">Payment Details</h3>
                            {subscriptionLoading && (
                                <RefreshCw className="h-4 w-4 animate-spin text-green-600" />
                            )}
                        </div>

                        {/* Subscription Status */}
                        <div className="flex justify-between items-center">
                            <span className="text-sm text-green-700 dark:text-green-300">Subscription Status</span>
                            <span className={`font-medium px-2 py-1 rounded-full text-xs ${
                                isSubscriptionActive 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-orange-100 text-orange-800'
                            }`}>
                                {subscriptionLoading 
                                    ? 'Checking...' 
                                    : isSubscriptionActive 
                                        ? 'Active ✓' 
                                        : 'Pending Activation'
                                }
                            </span>
                        </div>

                        {/* Plan Name - Use live data if available, fallback to props */}
                        <div className="flex justify-between items-center">
                            <span className="text-sm text-green-700 dark:text-green-300">Plan</span>
                            <span className="font-medium text-green-800 dark:text-green-200">
                                {subscriptionPlan?.name || finalPlanName || 'Loading...'}
                            </span>
                        </div>

                        {/* Amount */}
                        <div className="flex justify-between items-center">
                            <span className="text-sm text-green-700 dark:text-green-300">Amount Paid</span>
                            <span className="font-bold text-green-800 dark:text-green-200">
                                ₹{(subscriptionPlan?.price ? Number(subscriptionPlan.price) : finalAmount)?.toLocaleString() || 'Loading...'}
                            </span>
                        </div>

                        {finalPaymentId && (
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-green-700 dark:text-green-300">Payment ID</span>
                                <span className="font-mono text-xs text-green-800 dark:text-green-200">
                                    {finalPaymentId}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Subscription Error State */}
                    {subscriptionError && (
                        <div className="rounded-lg border border-orange-200 bg-orange-50 dark:bg-orange-950/30 dark:border-orange-800 p-4 space-y-3">
                            <h3 className="font-semibold text-orange-800 dark:text-orange-200">Subscription Status Check Failed</h3>
                            <p className="text-sm text-orange-700 dark:text-orange-300">
                                We couldn't verify your subscription status. Your payment was successful, but there might be a delay in activation.
                            </p>
                            <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={handleRefreshSubscription}
                                disabled={isRefreshing}
                                className="border-orange-300 text-orange-800 hover:bg-orange-100"
                            >
                                <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                                {isRefreshing ? 'Checking...' : 'Check Status'}
                            </Button>
                        </div>
                    )}

                    {/* What's Next */}
                    <div className="space-y-3">
                        <h3 className="font-semibold text-foreground">What's Next?</h3>
                        <div className="space-y-2 text-sm text-muted-foreground">
                            <div className="flex items-start gap-2">
                                <CheckCircle className="h-4 w-4 text-green-500 dark:text-green-400 mt-0.5 flex-shrink-0" />
                                <span>
                                    {isSubscriptionActive 
                                        ? 'Your subscription is now active and ready to use' 
                                        : subscriptionLoading
                                            ? 'Activating your subscription...' 
                                            : 'Your payment is being processed'
                                    }
                                </span>
                            </div>
                            <div className="flex items-start gap-2">
                                <CheckCircle className="h-4 w-4 text-green-500 dark:text-green-400 mt-0.5 flex-shrink-0" />
                                <span>You'll receive a confirmation email with your invoice</span>
                            </div>
                            <div className="flex items-start gap-2">
                                <CheckCircle className="h-4 w-4 text-green-500 dark:text-green-400 mt-0.5 flex-shrink-0" />
                                <span>
                                    {isSubscriptionActive 
                                        ? 'Access all premium features immediately' 
                                        : 'Access to premium features will be available shortly'
                                    }
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="space-y-3">
                        <Button asChild className="w-full" size="lg">
                            <Link href="/subscription/dashboard">
                                <Receipt className="mr-2 h-4 w-4" />
                                View Dashboard
                            </Link>
                        </Button>

                        <div className="grid grid-cols-2 gap-3">
                            <Button variant="outline" asChild>
                                <Link href="/subscription/manage">
                                    <Home className="mr-2 h-4 w-4" />
                                    Manage Plan
                                </Link>
                            </Button>

                            <Button variant="outline" asChild>
                                <Link href="/">
                                    <Download className="mr-2 h-4 w-4" />
                                    Go Home
                                </Link>
                            </Button>
                        </div>
                    </div>

                    {/* Footer Message */}
                    <div className="text-center pt-4 border-t">
                        <p className="text-xs text-muted-foreground">
                            Thank you for choosing Repset Platform!
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
