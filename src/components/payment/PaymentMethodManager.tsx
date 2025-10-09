"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ErrorClassifier, ErrorMonitor, PaymentError } from "@/lib/utils/errorHandling";
import { api } from "@/trpc/provider";
import { PaymentMethodType } from "@prisma/client";
import { AlertCircle, CheckCircle, CreditCard, Plus, Shield, Trash2 } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";

interface PaymentMethodWithDetails {
    id: string;
    userId: string;
    razorpayCustomerId: string | null;
    razorpayTokenId: string | null;
    methodType: PaymentMethodType;
    lastFourDigits: string | null;
    cardNetwork: string | null;
    bankName: string | null;
    upiId: string | null;
    nickname: string | null;
    expiryMonth: number | null;
    expiryYear: number | null;
    isDefault: boolean;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    lastUsedAt: Date | null;
}

declare global {
    interface Window {
        Razorpay: any;
    }
}

interface PaymentMethodManagerProps {
    className?: string;
    showAddButton?: boolean;
    onPaymentMethodAdded?: () => void;
}

export function PaymentMethodManager({ className, showAddButton, onPaymentMethodAdded }: PaymentMethodManagerProps) {
    const [showAddDialog, setShowAddDialog] = useState(false);
    const [isAddingMethod, setIsAddingMethod] = useState(false);
    const [razorpayLoaded, setRazorpayLoaded] = useState(false);
    const errorMonitor = ErrorMonitor.getInstance();

    // Load Razorpay script
    const loadRazorpayScript = () => {
        return new Promise<boolean>((resolve) => {
            if (typeof window !== 'undefined' && window.Razorpay) {
                setRazorpayLoaded(true);
                resolve(true);
                return;
            }

            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.async = true;
            script.onload = () => {
                setRazorpayLoaded(true);
                resolve(true);
            };
            script.onerror = () => {
                resolve(false);
            };
            document.body.appendChild(script);
        });
    };

    // Initialize Razorpay script on component mount
    useEffect(() => {
        loadRazorpayScript();
    }, []);

    // Fetch payment methods using tRPC
    const {
        data: paymentMethods = [],
        isLoading,
        error,
        refetch
    } = api.platform.paymentMethod.getAll.useQuery(undefined, {
        retry: (failureCount, error) => {
            const classification = ErrorClassifier.classifyRazorpayError(error);
            return classification.retryable && failureCount < 2;
        },
        onError: (error) => {
            const classification = ErrorClassifier.classifyRazorpayError(error);
            const paymentError = new PaymentError(
                error.message || 'Failed to fetch payment methods',
                classification.category,
                classification.severity,
                classification.retryable,
                {
                    operation: 'fetch_payment_methods',
                    component: 'PaymentMethodManager',
                    timestamp: new Date()
                },
                error
            );
            errorMonitor.recordError(paymentError);
            toast.error('Failed to load payment methods. Please try again.');
        }
    });

    // Delete payment method mutation
    const deletePaymentMethodMutation = api.platform.paymentMethod.delete.useMutation({
        onSuccess: () => {
            toast.success("Payment method removed successfully");
            refetch();
        },
        onError: (error) => {
            const classification = ErrorClassifier.classifyRazorpayError(error);
            const paymentError = new PaymentError(
                error.message || 'Failed to delete payment method',
                classification.category,
                classification.severity,
                classification.retryable,
                {
                    operation: 'delete_payment_method',
                    component: 'PaymentMethodManager',
                    timestamp: new Date()
                },
                error
            );
            errorMonitor.recordError(paymentError);
            toast.error('Failed to remove payment method. Please try again.');
        }
    });

    // Set default payment method mutation
    const setDefaultMutation = api.platform.paymentMethod.setDefault.useMutation({
        onSuccess: () => {
            toast.success("Default payment method updated");
            refetch();
        },
        onError: (error) => {
            const classification = ErrorClassifier.classifyRazorpayError(error);
            const paymentError = new PaymentError(
                error.message || 'Failed to set default payment method',
                classification.category,
                classification.severity,
                classification.retryable,
                {
                    operation: 'set_default_payment_method',
                    component: 'PaymentMethodManager',
                    timestamp: new Date()
                },
                error
            );
            errorMonitor.recordError(paymentError);
            toast.error('Failed to update default payment method. Please try again.');
        }
    });

    // Create Razorpay customer mutation
    const createRazorpayCustomerMutation = api.platform.paymentMethod.createRazorpayCustomer.useMutation({
        onError: (error) => {
            const classification = ErrorClassifier.classifyRazorpayError(error);
            const paymentError = new PaymentError(
                error.message || 'Failed to create Razorpay customer',
                classification.category,
                classification.severity,
                classification.retryable,
                {
                    operation: 'create_razorpay_customer',
                    component: 'PaymentMethodManager',
                    timestamp: new Date()
                },
                error
            );
            errorMonitor.recordError(paymentError);
            setIsAddingMethod(false);
            toast.error('Failed to add payment method. Please try again.');
        }
    });

    // Create payment method mutation
    const createPaymentMethodMutation = api.platform.paymentMethod.create.useMutation({
        onSuccess: () => {
            setIsAddingMethod(false);
            setShowAddDialog(false);
            toast.success("Payment method added successfully");
            refetch();
            onPaymentMethodAdded?.();
        },
        onError: (error) => {
            const classification = ErrorClassifier.classifyRazorpayError(error);
            const paymentError = new PaymentError(
                error.message || 'Failed to create payment method',
                classification.category,
                classification.severity,
                classification.retryable,
                {
                    operation: 'create_payment_method',
                    component: 'PaymentMethodManager',
                    timestamp: new Date()
                },
                error
            );
            errorMonitor.recordError(paymentError);
            setIsAddingMethod(false);
            toast.error('Failed to save payment method. Please try again.');
        }
    });

    // Validate payment method ownership before operations
    const validateOwnership = (methodId: string): boolean => {
        const method = paymentMethods.find(m => m.id === methodId);
        if (!method) {
            toast.error('Payment method not found');
            return false;
        }
        return true;
    };

    const handleSetDefault = (methodId: string) => {
        if (!validateOwnership(methodId)) return;
        setDefaultMutation.mutate({ id: methodId });
    };

    const handleRemoveMethod = (methodId: string) => {
        if (!validateOwnership(methodId)) return;

        const method = paymentMethods.find(m => m.id === methodId);
        if (method?.isDefault) {
            toast.error("Cannot remove default payment method");
            return;
        }

        deletePaymentMethodMutation.mutate({ id: methodId });
    };

    const handleAddMethod = async () => {
        if (!razorpayLoaded) {
            toast.error("Payment system not ready. Please try again.");
            return;
        }

        setIsAddingMethod(true);

        try {
            // First ensure we have a Razorpay customer
            let customerId = null;
            
            // Check if user already has payment methods (indicating existing customer)
            if (paymentMethods && paymentMethods.length > 0 && paymentMethods[0]) {
                customerId = paymentMethods[0].razorpayCustomerId;
            }

            // If no customer ID, create one
            if (!customerId) {
                const customerResult = await createRazorpayCustomerMutation.mutateAsync();
                customerId = customerResult.customerId;
            }

            if (!customerId) {
                throw new Error("Failed to create Razorpay customer");
            }

            // Create a minimal order for payment method collection
            const options = {
                key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
                amount: 100, // ₹1 for payment method tokenization
                currency: 'INR',
                name: "Add Payment Method",
                description: "Save payment method for future use",
                customer_id: customerId,
                handler: async (response: any) => {
                    try {
                        // For demo purposes, create a mock payment method
                        // In a real implementation, you would extract actual payment method details
                        // from the Razorpay response and save them
                        const mockPaymentMethodData = {
                            methodType: PaymentMethodType.CARD,
                            lastFourDigits: "1234", // This would come from Razorpay response
                            cardNetwork: "VISA", // This would come from Razorpay response
                            nickname: "Demo Card ****1234",
                            razorpayTokenId: response.razorpay_payment_id,
                            isDefault: paymentMethods.length === 0, // First method is default
                        };

                        await createPaymentMethodMutation.mutateAsync(mockPaymentMethodData);
                        
                    } catch (error) {
                        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to save payment method:", error);
                        setIsAddingMethod(false);
                        toast.error("Failed to save payment method. Please try again.");
                    }
                },
                modal: {
                    ondismiss: () => {
                        setIsAddingMethod(false);
                        toast.info("Payment method addition cancelled");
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
                    purpose: "payment_method_tokenization",
                },
            };

            const razorpay = new window.Razorpay(options);
            
            razorpay.on('payment.failed', (response: any) => {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Payment method addition failed:", response.error);
                toast.error("Failed to add payment method. Please try again.");
                setIsAddingMethod(false);
            });

            razorpay.open();

        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error adding payment method:", error);
            toast.error("Failed to add payment method. Please try again.");
            setIsAddingMethod(false);
        }
    };

    const getMethodIcon = (method: PaymentMethodWithDetails) => {
        switch (method.methodType) {
            case PaymentMethodType.CARD:
                return <CreditCard className="h-5 w-5" />;
            case PaymentMethodType.UPI:
                return <div className="h-5 w-5 bg-orange-500 rounded text-white text-xs flex items-center justify-center font-bold">U</div>;
            case PaymentMethodType.NETBANKING:
                return <div className="h-5 w-5 bg-blue-500 rounded text-white text-xs flex items-center justify-center font-bold">B</div>;
            case PaymentMethodType.WALLET:
                return <div className="h-5 w-5 bg-purple-500 rounded text-white text-xs flex items-center justify-center font-bold">W</div>;
            default:
                return <CreditCard className="h-5 w-5" />;
        }
    };

    const getMethodDisplay = (method: PaymentMethodWithDetails) => {
        switch (method.methodType) {
            case PaymentMethodType.CARD:
                return {
                    title: method.nickname || `${method.cardNetwork?.toUpperCase()} •••• ${method.lastFourDigits}`,
                    subtitle: method.expiryMonth && method.expiryYear
                        ? `Expires ${method.expiryMonth}/${method.expiryYear}`
                        : "Credit/Debit Card",
                };
            case PaymentMethodType.UPI:
                return {
                    title: method.nickname || method.upiId || "UPI",
                    subtitle: "UPI Payment",
                };
            case PaymentMethodType.NETBANKING:
                return {
                    title: method.nickname || method.bankName || "Net Banking",
                    subtitle: "Bank Account",
                };
            case PaymentMethodType.WALLET:
                return {
                    title: method.nickname || "Digital Wallet",
                    subtitle: "Wallet Payment",
                };
            default:
                return {
                    title: method.nickname || "Payment Method",
                    subtitle: "",
                };
        }
    };

    return (
        <Card className={className}>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle>Payment Methods</CardTitle>
                        <CardDescription>
                            Manage your saved payment methods for subscriptions
                        </CardDescription>
                    </div>
                    <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
                        <DialogTrigger asChild>
                            <Button variant="outline" size="sm">
                                <Plus className="h-4 w-4 mr-2" />
                                Add Method
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Add Payment Method</DialogTitle>
                                <DialogDescription>
                                    Add a new payment method for your subscriptions
                                </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                                <div className="flex items-center gap-3 p-4 border rounded-lg">
                                    <Shield className="h-5 w-5 text-green-500" />
                                    <div className="text-sm">
                                        <div className="font-medium">Secure Payment</div>
                                        <div className="text-muted-foreground">
                                            Your payment information is encrypted and secure
                                        </div>
                                    </div>
                                </div>
                                <Button
                                    onClick={handleAddMethod}
                                    disabled={isAddingMethod || !razorpayLoaded}
                                    className="w-full"
                                >
                                    {isAddingMethod ? (
                                        <>
                                            <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                                            Adding Method...
                                        </>
                                    ) : !razorpayLoaded ? (
                                        "Loading Payment System..."
                                    ) : (
                                        "Add Payment Method"
                                    )}
                                </Button>
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="text-center py-8">
                        <div className="h-8 w-8 mx-auto animate-spin rounded-full border-2 border-primary border-t-transparent mb-4" />
                        <p className="text-muted-foreground">Loading payment methods...</p>
                    </div>
                ) : error ? (
                    <div className="text-center py-8">
                        <AlertCircle className="h-12 w-12 mx-auto text-red-500 mb-4" />
                        <p className="text-red-600 mb-4">Failed to load payment methods</p>
                        <Button onClick={() => refetch()} variant="outline">
                            Try Again
                        </Button>
                    </div>
                ) : paymentMethods.length === 0 ? (
                    <div className="text-center py-8">
                        <CreditCard className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                        <p className="text-muted-foreground mb-4">No payment methods saved</p>
                        <Button onClick={() => setShowAddDialog(true)}>
                            <Plus className="h-4 w-4 mr-2" />
                            Add Your First Method
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {paymentMethods.map((method) => {
                            const display = getMethodDisplay(method);
                            return (
                                <div
                                    key={method.id}
                                    className="flex items-center justify-between p-4 border rounded-lg"
                                >
                                    <div className="flex items-center space-x-4">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                                            {getMethodIcon(method)}
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-medium">{display.title}</span>
                                                {method.isDefault && (
                                                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                                                        <CheckCircle className="h-3 w-3 mr-1" />
                                                        Default
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="text-sm text-muted-foreground">
                                                {display.subtitle}
                                                {method.lastUsedAt && (
                                                    <span className="ml-2">
                                                        • Last used {new Date(method.lastUsedAt).toLocaleDateString()}
                                                    </span>
                                                )}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center space-x-2">
                                        {!method.isDefault && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleSetDefault(method.id)}
                                                disabled={setDefaultMutation.isLoading || deletePaymentMethodMutation.isLoading}
                                            >
                                                {setDefaultMutation.isLoading ? (
                                                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                                ) : (
                                                    "Set Default"
                                                )}
                                            </Button>
                                        )}

                                        {!method.isDefault && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleRemoveMethod(method.id)}
                                                disabled={deletePaymentMethodMutation.isLoading || setDefaultMutation.isLoading}
                                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                            >
                                                {deletePaymentMethodMutation.isLoading ? (
                                                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                                ) : (
                                                    <Trash2 className="h-4 w-4" />
                                                )}
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Security Notice */}
                <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                    <div className="flex items-start gap-3">
                        <Shield className="h-5 w-5 text-blue-600 mt-0.5" />
                        <div className="text-sm">
                            <div className="font-medium text-blue-800">Secure & Encrypted</div>
                            <div className="text-blue-700">
                                All payment methods are securely stored and encrypted. We never store your complete card details.
                            </div>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}