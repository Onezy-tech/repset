"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/trpc/provider";
import { AlertCircle, CreditCard, Lock, RefreshCw, Shield, Wifi, WifiOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { usePaymentSessionMonitoring } from "../../hooks/usePaymentSessionMonitoring";
import { useRazorpayCSP } from "../../hooks/useRazorpayCSP";
import { Alert, AlertDescription } from "../ui/alert";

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

// Payment error types for better UX
enum PaymentErrorType {
    NETWORK_ERROR = 'NETWORK_ERROR',
    INSUFFICIENT_FUNDS = 'INSUFFICIENT_FUNDS',
    INVALID_CARD = 'INVALID_CARD',
    PAYMENT_DECLINED = 'PAYMENT_DECLINED',
    RAZORPAY_SCRIPT_FAILED = 'RAZORPAY_SCRIPT_FAILED',
    ORDER_CREATION_FAILED = 'ORDER_CREATION_FAILED',
    VERIFICATION_FAILED = 'VERIFICATION_FAILED',
    UNKNOWN_ERROR = 'UNKNOWN_ERROR'
}

interface PaymentError {
    type: PaymentErrorType;
    message: string;
    retryable: boolean;
    userMessage: string;
}

export function RazorpayPaymentForm({
    subscriptionId,
    planName,
    amount,
    onSuccess,
    onError,
}: RazorpayPaymentFormProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [paymentError, setPaymentError] = useState<PaymentError | null>(null);
    const [retryCount, setRetryCount] = useState(0);
    const [isOnline, setIsOnline] = useState(true);
    const [isProcessing, setIsProcessing] = useState(false);
    const router = useRouter();

    // Browser closure detection and session monitoring
    const paymentSessionMonitoring = usePaymentSessionMonitoring();

    // Use the new CSP-aware Razorpay hook
    const {
        isLoaded: razorpayLoaded,
        isLoading: razorpayLoading,
        error: razorpayError,
        status: cspStatus,
        retry: retryRazorpayLoad,
        clearError: clearRazorpayError
    } = useRazorpayCSP({
        autoLoad: true,
        onLoad: (success) => {
            if (!success && razorpayError) {
                const error = classifyError({ message: razorpayError });
                setPaymentError(error);
            }
        },
        onError: (error) => {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Razorpay CSP Error:', error);
        },
        onCSPViolation: (violation) => {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Razorpay CSP Violation:', violation);
            toast.error('Payment system blocked by security policy. Please contact support.');
        }
    });

    // Prevent double submissions
    const paymentInProgress = useRef(false);
    const maxRetries = 3;

    const createPaymentOrderMutation = api.platform.subscription.createPaymentOrder.useMutation();
    const verifyPaymentMutation = api.platform.subscription.verifyPayment.useMutation();

    // Network status monitoring
    useEffect(() => {
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    // Cleanup payment session on unmount
    useEffect(() => {
        return () => {
            paymentSessionMonitoring.cleanup();
        };
    }, [paymentSessionMonitoring]);

    // Error classification helper
    const classifyError = useCallback((error: any): PaymentError => {
        // Network errors
        if (!isOnline || error?.code === 'NETWORK_ERROR' || error?.message?.includes('network')) {
            return {
                type: PaymentErrorType.NETWORK_ERROR,
                message: error?.message || 'Network connection error',
                retryable: true,
                userMessage: 'Network error. Please check your connection and try again.'
            };
        }

        // Razorpay specific errors
        if (error?.error?.code) {
            switch (error.error.code) {
                case 'BAD_REQUEST_ERROR':
                    if (error.error.description?.includes('insufficient')) {
                        return {
                            type: PaymentErrorType.INSUFFICIENT_FUNDS,
                            message: error.error.description,
                            retryable: true,
                            userMessage: 'Insufficient funds. Please try a different payment method.'
                        };
                    }
                    if (error.error.description?.includes('card') || error.error.description?.includes('invalid')) {
                        return {
                            type: PaymentErrorType.INVALID_CARD,
                            message: error.error.description,
                            retryable: true,
                            userMessage: 'Invalid card details. Please check and try again.'
                        };
                    }
                    return {
                        type: PaymentErrorType.PAYMENT_DECLINED,
                        message: error.error.description,
                        retryable: true,
                        userMessage: 'Payment declined. Please try a different payment method.'
                    };
                case 'GATEWAY_ERROR':
                case 'SERVER_ERROR':
                    return {
                        type: PaymentErrorType.NETWORK_ERROR,
                        message: error.error.description,
                        retryable: true,
                        userMessage: 'Payment gateway error. Please try again in a moment.'
                    };
                default:
                    return {
                        type: PaymentErrorType.PAYMENT_DECLINED,
                        message: error.error.description,
                        retryable: true,
                        userMessage: 'Payment failed. Please try again or contact support.'
                    };
            }
        }

        // Order creation errors
        if (error?.message?.includes('order') || error?.message?.includes('create')) {
            return {
                type: PaymentErrorType.ORDER_CREATION_FAILED,
                message: error.message,
                retryable: true,
                userMessage: 'Failed to create payment order. Please try again.'
            };
        }

        // Verification errors
        if (error?.message?.includes('verification') || error?.message?.includes('verify')) {
            return {
                type: PaymentErrorType.VERIFICATION_FAILED,
                message: error.message,
                retryable: false,
                userMessage: 'Payment verification failed. Please contact support if amount was deducted.'
            };
        }

        // Default error
        return {
            type: PaymentErrorType.UNKNOWN_ERROR,
            message: error?.message || 'Unknown error occurred',
            retryable: true,
            userMessage: 'Payment failed. Please try again or contact support.'
        };
    }, [isOnline]);

    // Script loading is now handled by the useRazorpayCSP hook

    const handlePayment = async () => {
        // Prevent double submissions
        if (paymentInProgress.current || isProcessing) {
            return;
        }

        // Check network connectivity
        if (!isOnline) {
            const error = classifyError({ code: 'NETWORK_ERROR' });
            setPaymentError(error);
            toast.error(error.userMessage);
            return;
        }

        // Check if Razorpay is loaded
        if (!razorpayLoaded) {
            if (razorpayError || !cspStatus.cspCompliant) {
                const error: PaymentError = {
                    type: PaymentErrorType.RAZORPAY_SCRIPT_FAILED,
                    message: razorpayError || 'Razorpay script failed to load due to CSP restrictions',
                    retryable: true,
                    userMessage: cspStatus.cspCompliant
                        ? 'Payment system failed to load. Please refresh the page and try again.'
                        : 'Payment system blocked by security policy. Please contact support.'
                };
                setPaymentError(error);
                toast.error(error.userMessage);
                return;
            } else {
                toast.error("Payment system is loading. Please wait a moment and try again.");
                return;
            }
        }

        setIsLoading(true);
        setIsProcessing(true);
        setPaymentError(null);
        paymentInProgress.current = true;

        // Start payment session monitoring
        await paymentSessionMonitoring.startSession({
            subscriptionId,
            onBrowserClosure: () => {
                toast.warning('Browser closure detected. We will verify your payment status.');
            },
            onSessionError: (error) => {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Payment session error:', error);
            }
        });

        try {
            // Create payment order with retry logic
            let orderResponse;
            let orderAttempts = 0;
            const maxOrderAttempts = 2;

            while (orderAttempts < maxOrderAttempts) {
                try {
                    orderResponse = await createPaymentOrderMutation.mutateAsync({
                        subscriptionId,
                    });
                    break;
                } catch (orderError) {
                    orderAttempts++;
                    if (orderAttempts >= maxOrderAttempts) {
                        throw orderError;
                    }
                    // Wait before retry
                    await new Promise(resolve => setTimeout(resolve, 1000 * orderAttempts));
                }
            }

            if (!orderResponse?.success || !orderResponse.data) {
                throw new Error("Failed to create payment order");
            }

            const order = orderResponse.data;

            // Update session with order details
            paymentSessionMonitoring.updateSession({
                orderId: order.orderId,
            });

            // Configure Razorpay options
            const options = {
                key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID,
                amount: order.amount,
                currency: order.currency,
                name: "Repset Platform",
                description: `Subscription: ${planName}`,
                order_id: order.orderId,
                handler: async (response: any) => {
                    setIsProcessing(true);
                    try {
                        // Verify payment on server with retry logic
                        let verificationResponse;
                        let verifyAttempts = 0;
                        const maxVerifyAttempts = 2;

                        while (verifyAttempts < maxVerifyAttempts) {
                            try {
                                verificationResponse = await verifyPaymentMutation.mutateAsync({
                                    subscriptionId,
                                    razorpay_order_id: response.razorpay_order_id,
                                    razorpay_payment_id: response.razorpay_payment_id,
                                    razorpay_signature: response.razorpay_signature,
                                });
                                break;
                            } catch (verifyError) {
                                verifyAttempts++;
                                if (verifyAttempts >= maxVerifyAttempts) {
                                    throw verifyError;
                                }
                                // Wait before retry
                                await new Promise(resolve => setTimeout(resolve, 2000 * verifyAttempts));
                            }
                        }

                        if (verificationResponse?.success) {
                            // Update session with payment ID and complete
                            paymentSessionMonitoring.updateSession({
                                paymentId: response.razorpay_payment_id,
                            });
                            await paymentSessionMonitoring.completeSession();

                            toast.success("Payment successful! Your subscription is now active.");
                            onSuccess?.(response.razorpay_payment_id);
                            router.push("/subscription/success");
                        } else {
                            throw new Error("Payment verification failed");
                        }
                    } catch (error) {
                        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Payment verification error:", error);
                        const classifiedError = classifyError(error);
                        setPaymentError(classifiedError);
                        toast.error(classifiedError.userMessage);
                        onError?.(classifiedError.message);
                    } finally {
                        setIsProcessing(false);
                        paymentInProgress.current = false;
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
                    ondismiss: async () => {
                        setIsLoading(false);
                        setIsProcessing(false);
                        paymentInProgress.current = false;
                        await paymentSessionMonitoring.completeSession();
                        toast.info("Payment cancelled");
                    },
                    confirm_close: true, // Ask for confirmation before closing
                },
                retry: {
                    enabled: true,
                    max_count: 2
                },
                timeout: 300, // 5 minutes timeout
            };

            // Open Razorpay checkout
            const razorpay = new window.Razorpay(options);
            razorpay.on('payment.failed', async (response: any) => {
                const error = classifyError(response.error);
                setPaymentError(error);
                toast.error(error.userMessage);
                onError?.(error.message);
                setIsProcessing(false);
                paymentInProgress.current = false;
                await paymentSessionMonitoring.completeSession();
            });

            razorpay.open();
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Payment initiation error:", error);
            const classifiedError = classifyError(error);
            setPaymentError(classifiedError);
            toast.error(classifiedError.userMessage);
            onError?.(classifiedError.message);
            await paymentSessionMonitoring.completeSession();
        } finally {
            setIsLoading(false);
            if (!isProcessing) {
                paymentInProgress.current = false;
            }
        }
    };

    // Retry payment function
    const retryPayment = useCallback(async () => {
        if (retryCount >= maxRetries) {
            toast.error("Maximum retry attempts reached. Please contact support.");
            return;
        }

        setRetryCount(prev => prev + 1);
        setPaymentError(null);
        clearRazorpayError();

        // If script failed to load, try reloading it
        if (paymentError?.type === PaymentErrorType.RAZORPAY_SCRIPT_FAILED) {
            await retryRazorpayLoad();
        }

        // Wait a moment before retrying
        await new Promise(resolve => setTimeout(resolve, 1000));
        handlePayment();
    }, [retryCount, maxRetries, paymentError, retryRazorpayLoad, clearRazorpayError]);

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
                {/* Network Status Indicator */}
                {!isOnline && (
                    <Alert className="border-orange-200 bg-orange-50">
                        <WifiOff className="h-4 w-4 text-orange-600" />
                        <AlertDescription className="text-orange-800">
                            No internet connection. Please check your network and try again.
                        </AlertDescription>
                    </Alert>
                )}

                {/* Script Loading Error */}
                {(razorpayError || !cspStatus.cspCompliant) && !razorpayLoaded && (
                    <Alert className="border-red-200 bg-red-50">
                        <AlertCircle className="h-4 w-4 text-red-600" />
                        <AlertDescription className="text-red-800">
                            {!cspStatus.cspCompliant
                                ? 'Payment system blocked by security policy. Please contact support.'
                                : 'Payment system failed to load. Please refresh the page and try again.'
                            }
                            {cspStatus.errors.length > 0 && (
                                <details className="mt-2 text-xs">
                                    <summary className="cursor-pointer">Technical Details</summary>
                                    <ul className="mt-1 list-disc list-inside">
                                        {cspStatus.errors.slice(0, 3).map((error, index) => (
                                            <li key={index}>{error}</li>
                                        ))}
                                    </ul>
                                </details>
                            )}
                        </AlertDescription>
                    </Alert>
                )}

                {/* Payment Error Display */}
                {paymentError && (
                    <Alert className="border-red-200 bg-red-50">
                        <AlertCircle className="h-4 w-4 text-red-600" />
                        <AlertDescription className="text-red-800">
                            {paymentError.userMessage}
                            {paymentError.retryable && retryCount < maxRetries && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={retryPayment}
                                    className="ml-2 h-6 text-xs"
                                    disabled={isLoading || isProcessing}
                                >
                                    <RefreshCw className="mr-1 h-3 w-3" />
                                    Retry ({retryCount}/{maxRetries})
                                </Button>
                            )}
                        </AlertDescription>
                    </Alert>
                )}

                {/* Processing Status */}
                {isProcessing && (
                    <Alert className="border-blue-200 bg-blue-50">
                        <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                        <AlertDescription className="text-blue-800">
                            Processing your payment... Please do not close this window.
                        </AlertDescription>
                    </Alert>
                )}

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
                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        {isOnline ? (
                            <Wifi className="h-4 w-4 text-green-500" />
                        ) : (
                            <WifiOff className="h-4 w-4 text-red-500" />
                        )}
                        <span>{isOnline ? 'Connected' : 'No connection'}</span>
                    </div>
                </div>

                {/* Payment Button */}
                <Button
                    onClick={handlePayment}
                    disabled={isLoading || !razorpayLoaded || !isOnline || isProcessing || paymentInProgress.current || razorpayLoading}
                    className="w-full"
                    size="lg"
                >
                    {isLoading || isProcessing ? (
                        <>
                            <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                            {isProcessing ? 'Processing Payment...' : 'Preparing Payment...'}
                        </>
                    ) : razorpayLoading || !razorpayLoaded ? (
                        <>
                            <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                            Loading Payment System...
                        </>
                    ) : !isOnline ? (
                        <>
                            <WifiOff className="mr-2 h-4 w-4" />
                            No Internet Connection
                        </>
                    ) : (
                        <>
                            <Lock className="mr-2 h-4 w-4" />
                            Pay ₹{amount.toLocaleString()}
                        </>
                    )}
                </Button>

                {/* Retry Button for Script Loading */}
                {(razorpayError || !cspStatus.cspCompliant) && !razorpayLoaded && (
                    <Button
                        variant="outline"
                        onClick={retryRazorpayLoad}
                        className="w-full"
                        disabled={razorpayLoading}
                    >
                        <RefreshCw className="mr-2 h-4 w-4" />
                        {cspStatus.cspCompliant ? 'Reload Payment System' : 'Contact Support'}
                    </Button>
                )}

                {/* CSP Status Indicator (Development Only) */}
                {process.env.NODE_ENV === 'development' && (
                    <div className="text-xs text-muted-foreground space-y-1">
                        <div>CSP Status: {cspStatus.cspCompliant ? '✅ Compliant' : '❌ Violations'}</div>
                        {cspStatus.fallbackUsed && <div>🔄 Fallback URL used</div>}
                        {cspStatus.integrityVerified && <div>🔒 Integrity verified</div>}
                    </div>
                )}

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
