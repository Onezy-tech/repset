"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/trpc/provider";
import { CreditCard, Lock, Plus, Wallet } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PaymentMethodManager } from "./PaymentMethodManager";

interface EnhancedPaymentFormProps {
    subscriptionId: string;
    planName: string;
    amount: number;
    onSuccess?: (paymentId: string) => void;
    onError?: (error: string) => void;
}

export function EnhancedPaymentForm({
    subscriptionId,
    planName,
    amount,
    onSuccess,
    onError,
}: EnhancedPaymentFormProps) {
    const [selectedMethodId, setSelectedMethodId] = useState<string | null>(null);
    const [showAllMethods, setShowAllMethods] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    // Fetch user's payment methods
    const { data: paymentMethods, refetch: refetchMethods } = api.platform.paymentMethod.getAll.useQuery();
    const createPaymentOrderMutation = api.platform.subscription.createPaymentOrder.useMutation();
    const verifyPaymentMutation = api.platform.subscription.verifyPayment.useMutation();

    // Default payment method (first one or explicitly marked as default)
    const defaultMethod = paymentMethods?.find(method => method.isDefault) || paymentMethods?.[0];
    const hasPaymentMethods = paymentMethods && paymentMethods.length > 0;

    // Handle payment with selected method
    const handlePayment = async (methodId?: string) => {
        if (isProcessing) return;
        
        setIsProcessing(true);

        try {
            // Create payment order
            const orderResponse = await createPaymentOrderMutation.mutateAsync({
                subscriptionId,
            });

            if (!orderResponse?.success || !orderResponse.data) {
                throw new Error("Failed to create payment order");
            }

            const order = orderResponse.data;
            const selectedMethod = methodId ? paymentMethods?.find(m => m.id === methodId) : defaultMethod;

            // Configure Razorpay options
            const options = {
                key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
                amount: order.amount,
                currency: order.currency,
                name: "Repset Platform",
                description: `Subscription: ${planName}`,
                order_id: order.orderId,
                ...(selectedMethod?.razorpayCustomerId && {
                    customer_id: selectedMethod.razorpayCustomerId
                }),
                ...(selectedMethod?.razorpayTokenId && {
                    token: selectedMethod.razorpayTokenId
                }),
                handler: async (response: any) => {
                    try {
                        const verificationResponse = await verifyPaymentMutation.mutateAsync({
                            subscriptionId,
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature,
                        });

                        if (verificationResponse?.success) {
                            toast.success("Payment successful! Your subscription is now active.");
                            onSuccess?.(response.razorpay_payment_id);
                        } else {
                            throw new Error("Payment verification failed");
                        }
                    } catch (error) {
                        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Payment verification error:", error);
                        toast.error("Payment verification failed. Please contact support.");
                        onError?.("Payment verification failed");
                    } finally {
                        setIsProcessing(false);
                    }
                },
                modal: {
                    ondismiss: () => {
                        setIsProcessing(false);
                        toast.info("Payment cancelled");
                    },
                },
                theme: {
                    color: "#ef4444",
                },
                prefill: {
                    name: "",
                    email: "",
                    contact: "",
                },
                notes: {
                    subscription_id: subscriptionId,
                    plan_name: planName,
                    ...(selectedMethod && {
                        payment_method_id: selectedMethod.id,
                        saved_method: "true"
                    })
                },
            };

            const razorpay = new (window as any).Razorpay(options);
            
            razorpay.on('payment.failed', (response: any) => {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Payment failed:", response.error);
                toast.error("Payment failed. Please try again.");
                onError?.(response.error?.description || "Payment failed");
                setIsProcessing(false);
            });

            razorpay.open();

        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Payment initiation error:", error);
            toast.error("Failed to initiate payment. Please try again.");
            onError?.("Payment initiation failed");
            setIsProcessing(false);
        }
    };

    // Handle new payment method (without saved methods)
    const handleNewPaymentMethod = () => {
        handlePayment(); // Call without methodId to use new payment method
    };

    return (
        <div className="space-y-6">
            {/* Payment Summary */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <CreditCard className="h-5 w-5" />
                        Payment Summary
                    </CardTitle>
                    <CardDescription>
                        Complete your {planName} subscription payment
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex justify-between items-center text-lg font-semibold">
                        <span>Total Amount</span>
                        <span>₹{amount.toLocaleString()}</span>
                    </div>
                </CardContent>
            </Card>

            {/* Saved Payment Methods */}
            {hasPaymentMethods && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                            <span>Saved Payment Methods</span>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setShowAllMethods(!showAllMethods)}
                            >
                                {showAllMethods ? 'Show Less' : `View All (${paymentMethods.length})`}
                            </Button>
                        </CardTitle>
                        <CardDescription>
                            Use a saved payment method for faster checkout
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {(showAllMethods ? paymentMethods : [defaultMethod]).filter((method): method is NonNullable<typeof method> => Boolean(method)).map((method) => (
                            <div
                                key={method.id}
                                className={`p-4 border rounded-lg cursor-pointer transition-all ${
                                    selectedMethodId === method.id || (!selectedMethodId && method.isDefault)
                                        ? "border-primary bg-primary/5 ring-1 ring-primary"
                                        : "border-border hover:border-primary/50"
                                }`}
                                onClick={() => setSelectedMethodId(method.id)}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                        <div className="p-2 rounded-lg bg-muted">
                                            {method.methodType === 'CARD' ? (
                                                <CreditCard className="h-4 w-4" />
                                            ) : (
                                                <Wallet className="h-4 w-4" />
                                            )}
                                        </div>
                                        <div>
                                            <div className="font-medium">
                                                {method.methodType === 'CARD'
                                                    ? `${method.cardNetwork} •••• ${method.lastFourDigits}`
                                                    : method.nickname || 'Payment Method'
                                                }
                                            </div>
                                            <div className="text-sm text-muted-foreground">
                                                {method.methodType === 'CARD' && method.expiryMonth && method.expiryYear
                                                    ? `Expires ${method.expiryMonth}/${method.expiryYear}`
                                                    : method.methodType
                                                }
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        {method.isDefault && (
                                            <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">
                                                Default
                                            </span>
                                        )}
                                        <div className={`w-4 h-4 rounded-full border-2 ${
                                            selectedMethodId === method.id || (!selectedMethodId && method.isDefault)
                                                ? "border-primary bg-primary"
                                                : "border-gray-300"
                                        }`}>
                                            {(selectedMethodId === method.id || (!selectedMethodId && method.isDefault)) && (
                                                <div className="w-full h-full rounded-full bg-white scale-50" />
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {/* Pay with selected method button */}
                        <Button
                            onClick={() => handlePayment(selectedMethodId || defaultMethod?.id)}
                            disabled={isProcessing}
                            className="w-full"
                            size="lg"
                        >
                            {isProcessing ? (
                                <>
                                    <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                                    Processing Payment...
                                </>
                            ) : (
                                <>
                                    <Lock className="mr-2 h-4 w-4" />
                                    Pay ₹{amount.toLocaleString()} with {
                                        selectedMethodId 
                                            ? paymentMethods?.find(m => m.id === selectedMethodId)?.nickname || 'Selected Method'
                                            : defaultMethod?.nickname || 'Default Method'
                                    }
                                </>
                            )}
                        </Button>
                    </CardContent>
                </Card>
            )}

            {/* New Payment Method Option */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Plus className="h-5 w-5" />
                        {hasPaymentMethods ? 'Use New Payment Method' : 'Add Payment Method'}
                    </CardTitle>
                    <CardDescription>
                        {hasPaymentMethods 
                            ? 'Pay with a different card or payment method'
                            : 'Add your first payment method to complete the purchase'
                        }
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <Button
                        onClick={handleNewPaymentMethod}
                        disabled={isProcessing}
                        className="w-full"
                        size="lg"
                        variant={hasPaymentMethods ? "outline" : "default"}
                    >
                        {isProcessing ? (
                            <>
                                <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                Processing Payment...
                            </>
                        ) : (
                            <>
                                <CreditCard className="mr-2 h-4 w-4" />
                                {hasPaymentMethods ? 'Pay with New Method' : `Pay ₹${amount.toLocaleString()}`}
                            </>
                        )}
                    </Button>
                </CardContent>
            </Card>

            {/* Payment Method Management */}
            {hasPaymentMethods && (
                <Card>
                    <CardHeader>
                        <CardTitle>Manage Payment Methods</CardTitle>
                        <CardDescription>
                            Add, remove, or modify your saved payment methods
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <PaymentMethodManager 
                            showAddButton={true}
                            onPaymentMethodAdded={() => {
                                refetchMethods();
                                toast.success("Payment method added! You can now use it for payments.");
                            }}
                        />
                    </CardContent>
                </Card>
            )}

            {/* Security Notice */}
            <div className="text-center text-sm text-muted-foreground">
                <div className="flex items-center justify-center gap-2 mb-2">
                    <Lock className="h-4 w-4" />
                    <span>Secured by 256-bit SSL encryption</span>
                </div>
                <p>Your payment information is encrypted and secure. Powered by Razorpay.</p>
            </div>
        </div>
    );
}
