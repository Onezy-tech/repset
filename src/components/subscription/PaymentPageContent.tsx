"use client";

import { RazorpayPaymentForm } from "@/components/payment/RazorpayPaymentForm";
import { BreadcrumbItem } from "@/components/ui/SubscriptionBreadcrumb";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/trpc/provider";
import { AlertCircle, ArrowLeft, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { PaymentProcessingSkeleton } from "./SubscriptionLoadingStates";
import ThemedSubscriptionWrapper from "./ThemedSubscriptionWrapper";

export function PaymentPageContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const subscriptionId = searchParams?.get("subscriptionId");
    const [paymentError, setPaymentError] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);

    const { data: subscriptionData, isLoading, error } = api.platform.subscription.getSubscriptionDetails.useQuery(
        undefined,
        { enabled: !!subscriptionId }
    );

    const breadcrumbs: BreadcrumbItem[] = [
        { label: "Subscription", href: "/subscription/dashboard" },
        { label: "Payment", current: true },
    ];

    const handlePaymentSuccess = (paymentId: string) => {
        setIsProcessing(true);
        router.push(`/subscription/success?paymentId=${paymentId}&subscriptionId=${subscriptionId}`);
    };

    const handlePaymentError = (error: string) => {
        setIsProcessing(false);
        setPaymentError(error);
    };



    // Invalid subscription ID
    if (!subscriptionId) {
        return (
            <ThemedSubscriptionWrapper
                title="Invalid Payment Link"
                description="The payment link is invalid or has expired"
                breadcrumbs={breadcrumbs}
            >
                <div className="max-w-md mx-auto">
                    <Card>
                        <CardHeader>
                            <CardTitle>Invalid Payment Link</CardTitle>
                            <CardDescription>
                                The payment link is invalid or has expired.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button asChild className="w-full">
                                <Link href="/#pricing">
                                    <ArrowLeft className="mr-2 h-4 w-4" />
                                    Back to Plans
                                </Link>
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </ThemedSubscriptionWrapper>
        );
    }

    // Loading state
    if (isLoading) {
        return (
            <ThemedSubscriptionWrapper
                title="Complete Your Payment"
                description="Secure payment powered by Razorpay"
                breadcrumbs={breadcrumbs}
            >
                <PaymentProcessingSkeleton />
            </ThemedSubscriptionWrapper>
        );
    }

    // Error state
    if (error) {
        return (
            <ThemedSubscriptionWrapper
                title="Payment Error"
                description="There was an issue loading your payment details"
                breadcrumbs={breadcrumbs}
            >
                <div className="max-w-md mx-auto">
                    <Card>
                        <CardHeader>
                            <CardTitle>Error Loading Payment</CardTitle>
                            <CardDescription>
                                There was an issue loading your payment details. Please try again.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <p className="text-sm text-muted-foreground">
                                Error: {error.message}
                            </p>
                            <div className="flex gap-2">
                                <Button
                                    onClick={() => window.location.reload()}
                                    className="flex-1"
                                >
                                    Try Again
                                </Button>
                                <Button asChild variant="outline" className="flex-1">
                                    <Link href="/subscription/dashboard">
                                        Dashboard
                                    </Link>
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </ThemedSubscriptionWrapper>
        );
    }

    // Payment error state
    if (paymentError) {
        return (
            <ThemedSubscriptionWrapper
                title="Payment Failed"
                description="There was an issue processing your payment"
                breadcrumbs={breadcrumbs}
            >
                <div className="max-w-md mx-auto">
                    <Card>
                        <CardHeader className="text-center">
                            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
                                <AlertCircle className="h-10 w-10 text-red-600" />
                            </div>
                            <CardTitle className="text-2xl font-bold text-red-800">
                                Payment Failed
                            </CardTitle>
                            <CardDescription className="text-base">
                                {paymentError || "We couldn't process your payment. Please try again."}
                            </CardDescription>
                        </CardHeader>

                        <CardContent className="space-y-6">
                            {/* Payment Details */}
                            {subscriptionData?.data && (
                                <div className="rounded-lg border bg-red-50 p-4 space-y-3">
                                    <h3 className="font-semibold text-red-800">Attempted Payment</h3>
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm text-red-700">Plan</span>
                                        <span className="font-medium text-red-800">{subscriptionData.data.plan.name}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm text-red-700">Amount</span>
                                        <span className="font-bold text-red-800">
                                            ₹{Number(subscriptionData.data.plan.price).toLocaleString()}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {/* Action Buttons */}
                            <div className="space-y-3">
                                <Button onClick={() => setPaymentError(null)} className="w-full" size="lg">
                                    <RefreshCw className="mr-2 h-4 w-4" />
                                    Try Again
                                </Button>

                                <div className="grid grid-cols-2 gap-3">
                                    <Button variant="outline" asChild>
                                        <Link href="/#pricing">
                                            <ArrowLeft className="mr-2 h-4 w-4" />
                                            Back to Plans
                                        </Link>
                                    </Button>

                                    <Button variant="outline" asChild>
                                        <Link href="/subscription/dashboard">
                                            Dashboard
                                        </Link>
                                    </Button>
                                </div>
                            </div>

                            {/* Footer Message */}
                            <div className="text-center pt-4 border-t">
                                <p className="text-xs text-muted-foreground">
                                    Your subscription is still pending. Complete payment to activate.
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </ThemedSubscriptionWrapper>
        );
    }

    // Subscription not found
    if (!subscriptionData?.data) {
        return (
            <ThemedSubscriptionWrapper
                title="Subscription Not Found"
                description="The subscription could not be found or has already been processed"
                breadcrumbs={breadcrumbs}
            >
                <div className="max-w-md mx-auto">
                    <Card>
                        <CardHeader>
                            <CardTitle>Subscription Not Found</CardTitle>
                            <CardDescription>
                                The subscription could not be found or has already been processed.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button asChild className="w-full">
                                <Link href="/subscription/dashboard">
                                    View Dashboard
                                </Link>
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </ThemedSubscriptionWrapper>
        );
    }

    // Processing state
    if (isProcessing) {
        return (
            <ThemedSubscriptionWrapper
                title="Processing Payment"
                description="Please wait while we process your payment"
                breadcrumbs={breadcrumbs}
            >
                <PaymentProcessingSkeleton />
            </ThemedSubscriptionWrapper>
        );
    }

    const subscription = subscriptionData.data;

    // Main payment form
    return (
        <ThemedSubscriptionWrapper
            title="Complete Your Payment"
            description="Secure payment powered by Razorpay"
            breadcrumbs={breadcrumbs}
            headerActions={
                <Button variant="ghost" asChild>
                    <Link href="/#pricing">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Plans
                    </Link>
                </Button>
            }
        >
            <div className="max-w-2xl mx-auto">
                {/* Payment Form */}
                <RazorpayPaymentForm
                    subscriptionId={subscription.id}
                    planName={subscription.plan.name}
                    amount={Number(subscription.plan.price)}
                    onSuccess={handlePaymentSuccess}
                    onError={handlePaymentError}
                />

                {/* Security Notice */}
                <div className="mt-8 text-center text-sm text-gray-400">
                    <p>
                        Your payment is secured with 256-bit SSL encryption.
                        <br />
                        We never store your payment information.
                    </p>
                </div>
            </div>
        </ThemedSubscriptionWrapper>
    );
}
