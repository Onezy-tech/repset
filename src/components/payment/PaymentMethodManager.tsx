"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CheckCircle, CreditCard, Plus, Shield, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface PaymentMethod {
    id: string;
    type: "card" | "upi" | "netbanking";
    last4?: string;
    brand?: string;
    expiryMonth?: number;
    expiryYear?: number;
    isDefault: boolean;
    upiId?: string;
    bankName?: string;
}

interface PaymentMethodManagerProps {
    className?: string;
}

export function PaymentMethodManager({ className }: PaymentMethodManagerProps) {
    const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([
        {
            id: "pm_1",
            type: "card",
            last4: "4242",
            brand: "visa",
            expiryMonth: 12,
            expiryYear: 2025,
            isDefault: true,
        },
        {
            id: "pm_2",
            type: "upi",
            upiId: "user@paytm",
            isDefault: false,
        },
    ]);

    const [isAddingMethod, setIsAddingMethod] = useState(false);
    const [showAddDialog, setShowAddDialog] = useState(false);

    const handleSetDefault = (methodId: string) => {
        setPaymentMethods(methods =>
            methods.map(method => ({
                ...method,
                isDefault: method.id === methodId,
            }))
        );
        toast.success("Default payment method updated");
    };

    const handleRemoveMethod = (methodId: string) => {
        const method = paymentMethods.find(m => m.id === methodId);
        if (method?.isDefault) {
            toast.error("Cannot remove default payment method");
            return;
        }

        setPaymentMethods(methods => methods.filter(m => m.id !== methodId));
        toast.success("Payment method removed");
    };

    const handleAddMethod = () => {
        setIsAddingMethod(true);
        // In a real implementation, this would integrate with Razorpay's
        // payment method collection flow
        setTimeout(() => {
            const newMethod: PaymentMethod = {
                id: `pm_${Date.now()}`,
                type: "card",
                last4: "1234",
                brand: "mastercard",
                expiryMonth: 6,
                expiryYear: 2026,
                isDefault: false,
            };
            setPaymentMethods(methods => [...methods, newMethod]);
            setIsAddingMethod(false);
            setShowAddDialog(false);
            toast.success("Payment method added successfully");
        }, 2000);
    };

    const getMethodIcon = (method: PaymentMethod) => {
        switch (method.type) {
            case "card":
                return <CreditCard className="h-5 w-5" />;
            case "upi":
                return <div className="h-5 w-5 bg-orange-500 rounded text-white text-xs flex items-center justify-center font-bold">U</div>;
            case "netbanking":
                return <div className="h-5 w-5 bg-blue-500 rounded text-white text-xs flex items-center justify-center font-bold">B</div>;
            default:
                return <CreditCard className="h-5 w-5" />;
        }
    };

    const getMethodDisplay = (method: PaymentMethod) => {
        switch (method.type) {
            case "card":
                return {
                    title: `${method.brand?.toUpperCase()} •••• ${method.last4}`,
                    subtitle: `Expires ${method.expiryMonth}/${method.expiryYear}`,
                };
            case "upi":
                return {
                    title: method.upiId || "UPI",
                    subtitle: "UPI Payment",
                };
            case "netbanking":
                return {
                    title: method.bankName || "Net Banking",
                    subtitle: "Bank Account",
                };
            default:
                return {
                    title: "Payment Method",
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
                                    disabled={isAddingMethod}
                                    className="w-full"
                                >
                                    {isAddingMethod ? (
                                        <>
                                            <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                                            Adding Method...
                                        </>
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
                {paymentMethods.length === 0 ? (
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
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center space-x-2">
                                        {!method.isDefault && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleSetDefault(method.id)}
                                            >
                                                Set Default
                                            </Button>
                                        )}

                                        {!method.isDefault && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleRemoveMethod(method.id)}
                                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                            >
                                                <Trash2 className="h-4 w-4" />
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