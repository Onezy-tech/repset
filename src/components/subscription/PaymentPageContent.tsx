"use client";

import { PaymentFailure } from "@/components/payment/PaymentFailure";
import { RazorpayPaymentForm } from "@/components/payment/RazorpayPaymentForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/trpc/provider";
import { ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export function PaymentPageContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const subscriptionId = searchParams?.get("subscriptionId");
    const [paymentError, setPaymentError] = useState<string | null>(null);

    const { data: subscriptionData, isLoading } = api.platform.subscription.getSubscriptionDetails.useQuery(
        undefined,
        { enabled: !!subscriptionId }
    );

    const handlePaymentSuccess = (paymentId: string) => {
        router.push(`/subscription/success?paymentId=${paymentId}&subscriptionId=${subscriptionId}`);
    };

    const handlePaymentError = (error: string) => {
        setPaymentError(error);
    };

    if (!subscriptionId) {
        return (
            <div className="container mx-auto py-8 px-4">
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
                                <Link href="/pricing">
                                    <ArrowLeft className="mr-2 h-4 w-4" />
                                    Back to Plans
                                </Link>
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="container mx-auto py-8 px-4">
                <div className="max-w-md mx-auto">
                    <Card>
                        <CardContent className="flex items-center justify-center py-8">
                            <Loader2 className="h-8 w-8 animate-spin" />
                            <span className="ml-2">Loading payment details...</span>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    if (paymentError) {
        return (
            <PaymentFailure
                error={paymentError}
                subscriptionId={subscriptionId}
                planName={subscriptionData?.data?.plan.name}
                amount={subscriptionData?.data ? Number(subscriptionData.data.plan.price) : undefined}
                onRetry={() => setPaymentError(null)}
            />
        );
    }

    if (!subscriptionData?.data) {
        return (
            <div className="container mx-auto py-8 px-4">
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
            </div>
        );
    }

    const subscription = subscriptionData.data;

    return (
        <div className="container mx-auto py-8 px-4">
            <div className="max-w-2xl mx-auto">
                {/* Header */}
                <div className="mb-8 text-center">
                    <h1 className="text-3xl font-bold mb-2">Complete Your Payment</h1>
                    <p className="text-muted-foreground">
                        Secure payment powered by Razorpay
                    </p>
                </div>

                {/* Back Button */}
                <div className="mb-6">
                    <Button variant="ghost" asChild>
                        <Link href="/pricing">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Plans
                        </Link>
                    </Button>
                </div>

                {/* Payment Form */}
                <RazorpayPaymentForm
                    subscriptionId={subscription.id}
                    planName={subscription.plan.name}
                    amount={Number(subscription.plan.price)}
                    onSuccess={handlePaymentSuccess}
                    onError={handlePaymentError}
                />

                {/* Security Notice */}
                <div className="mt-8 text-center text-sm text-muted-foreground">
                    <p>
                        Your payment is secured with 256-bit SSL encryption.
                        <br />
                        We never store your payment information.
                    </p>
                </div>
            </div>
        </div>
    );
}