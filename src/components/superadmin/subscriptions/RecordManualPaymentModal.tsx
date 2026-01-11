"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/trpc";
import { AlertCircle, Loader2, Receipt } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface RecordManualPaymentModalProps {
    isOpen: boolean;
    onClose: () => void;
    subscriptionId: string;
    subscriptionDetails?: {
        planName: string;
        planPrice: number;
        userName: string;
        userEmail: string;
    };
    onSuccess?: () => void;
}

export default function RecordManualPaymentModal({
    isOpen,
    onClose,
    subscriptionId,
    subscriptionDetails,
    onSuccess,
}: RecordManualPaymentModalProps) {
    const [formData, setFormData] = useState({
        amount: subscriptionDetails?.planPrice || 0,
        paymentType: "BANK_TRANSFER" as "CASH" | "BANK_TRANSFER" | "CHEQUE" | "UPI" | "OTHER",
        notes: "",
        activateSubscription: true,
    });

    const utils = api.useUtils();

    const recordPaymentMutation = api.superAdmin.subscriptions.recordManualPayment.useMutation({
        onSuccess: (response) => {
            toast.success(response.message || "Payment recorded successfully", {
                description: response.data?.payment.receiptNumber ? `Receipt: ${response.data.payment.receiptNumber}` : undefined,
            });

            // Invalidate queries to refresh data
            utils.superAdmin.subscriptions.getAllSubscriptions.invalidate();
            utils.superAdmin.subscriptions.getSubscriptionById.invalidate({ subscriptionId });
            utils.superAdmin.subscriptions.getSubscriptionAnalytics.invalidate();

            onSuccess?.();
            handleClose();
        },
        onError: (error) => {
            toast.error("Failed to record payment", {
                description: error.message,
            });
        },
    });

    const handleClose = () => {
        setFormData({
            amount: subscriptionDetails?.planPrice || 0,
            paymentType: "BANK_TRANSFER",
            notes: "",
            activateSubscription: true,
        });
        onClose();
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (formData.amount <= 0) {
            toast.error("Amount must be greater than 0");
            return;
        }

        recordPaymentMutation.mutate({
            subscriptionId,
            amount: formData.amount,
            paymentType: formData.paymentType,
            notes: formData.notes || undefined,
            activateSubscription: formData.activateSubscription,
        });
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Receipt className="h-5 w-5" />
                        Record Manual Payment
                    </DialogTitle>
                    <DialogDescription>
                        Record a manual payment for this platform subscription
                    </DialogDescription>
                </DialogHeader>

                {subscriptionDetails && (
                    <Alert>
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                            <div className="text-sm space-y-1">
                                <p><strong>User:</strong> {subscriptionDetails.userName} ({subscriptionDetails.userEmail})</p>
                                <p><strong>Plan:</strong> {subscriptionDetails.planName}</p>
                                <p><strong>Plan Price:</strong> ₹{subscriptionDetails.planPrice.toLocaleString()}</p>
                            </div>
                        </AlertDescription>
                    </Alert>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="amount">
                            Amount (₹) <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="amount"
                            type="number"
                            min="0"
                            step="0.01"
                            value={formData.amount}
                            onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
                            placeholder="Enter payment amount"
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="paymentType">
                            Payment Method <span className="text-red-500">*</span>
                        </Label>
                        <Select
                            value={formData.paymentType}
                            onValueChange={(value: any) => setFormData({ ...formData, paymentType: value })}
                        >
                            <SelectTrigger id="paymentType">
                                <SelectValue placeholder="Select payment method" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                                <SelectItem value="CASH">Cash</SelectItem>
                                <SelectItem value="CHEQUE">Cheque</SelectItem>
                                <SelectItem value="UPI">UPI</SelectItem>
                                <SelectItem value="OTHER">Other</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="notes">Payment Notes</Label>
                        <Textarea
                            id="notes"
                            value={formData.notes}
                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                            placeholder="Add payment details, reference numbers, or any relevant notes..."
                            rows={3}
                        />
                        <p className="text-xs text-muted-foreground">
                            Include transaction reference, date received, or any verification details
                        </p>
                    </div>

                    <div className="flex items-center space-x-2">
                        <Checkbox
                            id="activateSubscription"
                            checked={formData.activateSubscription}
                            onCheckedChange={(checked) =>
                                setFormData({ ...formData, activateSubscription: checked as boolean })
                            }
                        />
                        <Label
                            htmlFor="activateSubscription"
                            className="text-sm font-normal cursor-pointer"
                        >
                            Activate subscription immediately after recording payment
                        </Label>
                    </div>

                    {!formData.activateSubscription && (
                        <Alert>
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription className="text-xs">
                                Payment will be recorded but subscription will remain inactive.
                                You can activate it manually later.
                            </AlertDescription>
                        </Alert>
                    )}

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleClose}
                            disabled={recordPaymentMutation.isPending}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={recordPaymentMutation.isPending}
                        >
                            {recordPaymentMutation.isPending ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Recording...
                                </>
                            ) : (
                                "Record Payment"
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
