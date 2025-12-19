"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, ArrowLeft, CreditCard, HelpCircle, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

interface PaymentFailureContentProps {
    error?: string;
    subscriptionId?: string;
    planName?: string;
    amount?: number;
    onRetry?: () => void;
}

export function PaymentFailureContent({
    error,
    subscriptionId,
    planName,
    amount,
    onRetry,
}: PaymentFailureContentProps) {
    const router = useRouter();
    const searchParams = useSearchParams();

    // Get data from URL params if not provided as props
    const finalError = error || searchParams?.get("error") || "Payment failed";
    const finalSubscriptionId = subscriptionId || searchParams?.get("subscriptionId");
    const finalPlanName = planName || searchParams?.get("planName");
    const finalAmount = amount || Number(searchParams?.get("amount") || "0");

    const handleRetry = () => {
        if (onRetry) {
            onRetry();
        } else if (finalSubscriptionId) {
            router.push(`/subscription/payment?subscriptionId=${finalSubscriptionId}`);
        } else {
            router.push("/pricing");
        }
    };

    const getErrorMessage = (errorCode: string) => {
        switch (errorCode.toLowerCase()) {
            case "insufficient_funds":
                return "Your payment method has insufficient funds. Please try a different payment method.";
            case "card_declined":
                return "Your card was declined. Please check your card details or try a different payment method.";
            case "expired_card":
                return "Your card has expired. Please use a different payment method.";
            case "invalid_card":
                return "The card details are invalid. Please check and try again.";
            case "network_error":
                return "There was a network error. Please check your connection and try again.";
            case "payment_timeout":
                return "The payment timed out. Please try again.";
            default:
                return "We couldn't process your payment. Please try again or contact support if the issue persists.";
        }
    };

    const commonIssues = [
        {
            issue: "Card declined",
            solution: "Check your card details, ensure sufficient funds, or try a different card"
        },
        {
            issue: "Network issues",
            solution: "Check your internet connection and try again"
        },
        {
            issue: "Bank restrictions",
            solution: "Contact your bank to enable online transactions"
        },
        {
            issue: "Expired card",
            solution: "Use a card that hasn't expired"
        }
    ];

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-orange-50 p-4">
            <Card className="w-full max-w-md mx-auto">
                <CardHeader className="text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
                        <AlertCircle className="h-10 w-10 text-red-600" />
                    </div>
                    <CardTitle className="text-2xl font-bold text-red-800">
                        Payment Failed
                    </CardTitle>
                    <CardDescription className="text-base">
                        {getErrorMessage(finalError)}
                    </CardDescription>
                </CardHeader>

                <CardContent className="space-y-6">
                    {/* Payment Details */}
                    {(finalPlanName || finalAmount) && (
                        <div className="rounded-lg border bg-red-50 p-4 space-y-3">
                            <h3 className="font-semibold text-red-800">Attempted Payment</h3>

                            {finalPlanName && (
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-red-700">Plan</span>
                                    <span className="font-medium text-red-800">{finalPlanName}</span>
                                </div>
                            )}

                            {finalAmount && (
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-red-700">Amount</span>
                                    <span className="font-bold text-red-800">
                                        ₹{finalAmount.toLocaleString()}
                                    </span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Common Issues */}
                    <div className="space-y-3">
                        <h3 className="font-semibold">Common Issues & Solutions</h3>
                        <div className="space-y-2">
                            {commonIssues.map((item, index) => (
                                <div key={index} className="text-sm">
                                    <div className="font-medium text-gray-900">{item.issue}</div>
                                    <div className="text-muted-foreground">{item.solution}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="space-y-3">
                        <Button onClick={handleRetry} className="w-full" size="lg">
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
                                <Link href="/support">
                                    <HelpCircle className="mr-2 h-4 w-4" />
                                    Get Help
                                </Link>
                            </Button>
                        </div>
                    </div>

                    {/* Alternative Payment Methods */}
                    <div className="rounded-lg border bg-blue-50 p-4">
                        <h4 className="font-medium text-blue-800 mb-2">Need Help?</h4>
                        <p className="text-sm text-blue-700 mb-3">
                            If you continue to experience issues, try these alternatives:
                        </p>
                        <div className="space-y-1 text-sm text-blue-700">
                            <div className="flex items-center gap-2">
                                <CreditCard className="h-4 w-4" />
                                <span>Use a different payment method</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <HelpCircle className="h-4 w-4" />
                                <span>Contact our support team</span>
                            </div>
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
    );
}
