"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/trpc/provider";
import { CreditCard, Lock, Shield } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

interface RazorpayPaymentFormProps {
    subscriptionId: string;
    planName: string;
    amount: number;
    onSuccess?: (paymentId: string) => void;
    onError?: (error: string) => void;
}

declare global {
    interface Window {
        Razorpay: any;
    }
}

export function RazorpayPaymentForm({
    subscriptionId,
    planName,
    amount,
    onSuccess,
    onError,
}: RazorpayPaymentFormProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [razorpayLoaded, setRazorpayLoaded] = useState(false);
    const router = useRouter();

    const createPaymentOrderMutation = api.platform.subscription.createPaymentOrder.useMutation();
    const verifyPaymentMutation = api.platform.subscription.verifyPayment.useMutation();

    // Load Razorpay script
    useEffect(() => {
        const loadRazorpayScript = () => {
            return new Promise((resolve) => {
                if (window.Razorpay) {
                    setRazorpayLoaded(true);
                    resolve(true);
                    return;
                }

                const script = document.createElement("script");
                script.src = "https://checkout.razorpay.com/v1/checkout.js";
                script.onload = () => {
                    setRazorpayLoaded(true);
                    resolve(true);
                };
                script.onerror = () => {
                    console.error("Failed to load Razorpay script");
                    resolve(false);
                };
                document.body.appendChild(script);
            });
        };

        loadRazorpayScript();
    }, []);

    const handlePayment = async () => {
        if (!razorpayLoaded) {
            toast.error("Payment system is loading. Please try again.");
            return;
        }

        setIsLoading(true);

        try {
            // Create payment order
            const orderResponse = await createPaymentOrderMutation.mutateAsync({
                subscriptionId,
            });

            if (!orderResponse.success || !orderResponse.data) {
                throw new Error("Failed to create payment order");
            }

            const order = orderResponse.data;

            // Configure Razorpay options
            const options = {
                key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID,
                amount: order.amount,
                currency: order.currency,
                name: "Repset Platform",
                description: `Subscription: ${planName}`,
                order_id: order.orderId,
                handler: async (response: any) => {
                    try {
                        // Verify payment on server
                        const verificationResponse = await verifyPaymentMutation.mutateAsync({
                            subscriptionId,
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature,
                        });

                        if (verificationResponse.success) {
                            toast.success("Payment successful! Your subscription is now active.");
                            onSuccess?.(response.razorpay_payment_id);
                            router.push("/subscription/success");
                        } else {
                            throw new Error("Payment verification failed");
                        }
                    } catch (error) {
                        console.error("Payment verification error:", error);
                        toast.error("Payment verification failed. Please contact support.");
                        onError?.("Payment verification failed");
                    }
                },
                prefill: {
                    name: "",
                    email: "",
                    contact: "",
                },
                notes: {
                    subscription_id: subscriptionId,
                    plan_name: planName,
                },
                theme: {
                    color: "#ef4444", // Red theme matching the app
                },
                modal: {
                    ondismiss: () => {
                        setIsLoading(false);
                        toast.info("Payment cancelled");
                    },
                },
            };

            // Open Razorpay checkout
            const razorpay = new window.Razorpay(options);
            razorpay.open();
        } catch (error) {
            console.error("Payment initiation error:", error);
            toast.error("Failed to initiate payment. Please try again.");
            onError?.("Failed to initiate payment");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Card className="w-full max-w-md mx-auto">
            <CardHeader className="text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                    <CreditCard className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Complete Payment</CardTitle>
                <CardDescription>
                    Secure payment for {planName} subscription
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Payment Summary */}
                <div className="rounded-lg border bg-muted/50 p-4">
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium">Plan</span>
                        <span className="text-sm">{planName}</span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">Amount</span>
                        <span className="text-lg font-bold">₹{amount.toLocaleString()}</span>
                    </div>
                </div>

                {/* Security Features */}
                <div className="space-y-3">
                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        <Shield className="h-4 w-4 text-green-500" />
                        <span>256-bit SSL encryption</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        <Lock className="h-4 w-4 text-green-500" />
                        <span>PCI DSS compliant</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        <CreditCard className="h-4 w-4 text-green-500" />
                        <span>Multiple payment methods supported</span>
                    </div>
                </div>

                {/* Payment Button */}
                <Button
                    onClick={handlePayment}
                    disabled={isLoading || !razorpayLoaded}
                    className="w-full"
                    size="lg"
                >
                    {isLoading ? (
                        <>
                            <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                            Processing...
                        </>
                    ) : (
                        <>
                            <Lock className="mr-2 h-4 w-4" />
                            Pay ₹{amount.toLocaleString()}
                        </>
                    )}
                </Button>

                {/* Powered by Razorpay */}
                <div className="text-center">
                    <p className="text-xs text-muted-foreground">
                        Powered by{" "}
                        <span className="font-medium text-blue-600">Razorpay</span>
                    </p>
                </div>
            </CardContent>
        </Card>
    );
}