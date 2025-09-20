"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import confetti from "canvas-confetti";
import { CheckCircle, Download, Home, Receipt } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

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

    // Get data from URL params if not provided as props
    const finalPaymentId = paymentId || searchParams?.get("paymentId");
    const finalSubscriptionId = subscriptionId || searchParams?.get("subscriptionId");
    const finalPlanName = planName || searchParams?.get("planName");
    const finalAmount = amount || Number(searchParams?.get("amount") || "0");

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
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-blue-50 p-4">
            <Card className="w-full max-w-md mx-auto">
                <CardHeader className="text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                        <CheckCircle className="h-10 w-10 text-green-600" />
                    </div>
                    <CardTitle className="text-2xl font-bold text-green-800">
                        Payment Successful!
                    </CardTitle>
                    <CardDescription className="text-base">
                        Your subscription has been activated successfully
                    </CardDescription>
                </CardHeader>

                <CardContent className="space-y-6">
                    {/* Payment Details */}
                    {(finalPlanName || finalAmount) && (
                        <div className="rounded-lg border bg-green-50 p-4 space-y-3">
                            <h3 className="font-semibold text-green-800">Payment Details</h3>

                            {finalPlanName && (
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-green-700">Plan</span>
                                    <span className="font-medium text-green-800">{finalPlanName}</span>
                                </div>
                            )}

                            {finalAmount && (
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-green-700">Amount Paid</span>
                                    <span className="font-bold text-green-800">
                                        ₹{finalAmount.toLocaleString()}
                                    </span>
                                </div>
                            )}

                            {finalPaymentId && (
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-green-700">Payment ID</span>
                                    <span className="font-mono text-xs text-green-800">
                                        {finalPaymentId}
                                    </span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* What's Next */}
                    <div className="space-y-3">
                        <h3 className="font-semibold">What's Next?</h3>
                        <div className="space-y-2 text-sm text-muted-foreground">
                            <div className="flex items-start gap-2">
                                <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                                <span>Your subscription is now active and ready to use</span>
                            </div>
                            <div className="flex items-start gap-2">
                                <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                                <span>You'll receive a confirmation email with your invoice</span>
                            </div>
                            <div className="flex items-start gap-2">
                                <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                                <span>Access all premium features immediately</span>
                            </div>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="space-y-3">
                        <Button asChild className="w-full" size="lg">
                            <Link href="/subscription/dashboard">
                                <Home className="mr-2 h-4 w-4" />
                                Go to Dashboard
                            </Link>
                        </Button>

                        <div className="grid grid-cols-2 gap-3">
                            <Button variant="outline" asChild>
                                <Link href="/subscription/dashboard">
                                    <Receipt className="mr-2 h-4 w-4" />
                                    View Invoice
                                </Link>
                            </Button>

                            <Button variant="outline" asChild>
                                <Link href="/support">
                                    <Download className="mr-2 h-4 w-4" />
                                    Get Support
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