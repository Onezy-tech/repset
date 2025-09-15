"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/trpc";
import { AdjustmentType } from "@/types/enhanced-staff";
import { useUser } from "@clerk/nextjs";
import {
    AlertCircle,
    DollarSign,
    Minus,
    Plus
} from "lucide-react";
import React, { useState } from "react";
import { toast } from "sonner";

interface ManualAdjustmentModalProps {
    gymId: string;
    payrollId: string;
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export function ManualAdjustmentModal({
    gymId,
    payrollId,
    isOpen,
    onClose,
    onSuccess
}: ManualAdjustmentModalProps) {
    const { user } = useUser();
    const [adjustmentType, setAdjustmentType] = useState<AdjustmentType | "">("");
    const [amount, setAmount] = useState("");
    const [reason, setReason] = useState("");

    // Apply manual adjustment mutation
    const applyAdjustmentMutation = api.gym.enhancedStaff.applyManualAdjustment.useMutation({
        onSuccess: () => {
            toast.success("Manual adjustment applied successfully");
            onSuccess();
        },
        onError: (error) => {
            toast.error(error.message);
        }
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!adjustmentType || !amount || !reason) {
            toast.error("Please fill in all required fields");
            return;
        }

        const numericAmount = parseFloat(amount);
        if (isNaN(numericAmount) || numericAmount <= 0) {
            toast.error("Please enter a valid positive amount");
            return;
        }

        applyAdjustmentMutation.mutate({
            gymId,
            payrollId,
            adjustment: {
                type: adjustmentType as AdjustmentType,
                amount: numericAmount,
                reason,
                adjustedBy: user?.id || "Unknown"
            }
        });
    };

    const handleClose = () => {
        setAdjustmentType("");
        setAmount("");
        setReason("");
        onClose();
    };

    const getAdjustmentTypeInfo = (type: AdjustmentType) => {
        switch (type) {
            case AdjustmentType.BONUS:
                return {
                    label: "Bonus",
                    description: "Additional payment for performance or achievement",
                    icon: <Plus className="h-4 w-4 text-green-500" />,
                    color: "text-green-600"
                };
            case AdjustmentType.ALLOWANCE:
                return {
                    label: "Allowance",
                    description: "Additional compensation (travel, meal, etc.)",
                    icon: <Plus className="h-4 w-4 text-green-500" />,
                    color: "text-green-600"
                };
            case AdjustmentType.PENALTY:
                return {
                    label: "Penalty",
                    description: "Deduction for policy violations or damages",
                    icon: <Minus className="h-4 w-4 text-red-500" />,
                    color: "text-red-600"
                };
            case AdjustmentType.CORRECTION:
                return {
                    label: "Correction",
                    description: "Adjustment to correct calculation errors",
                    icon: <DollarSign className="h-4 w-4 text-blue-500" />,
                    color: "text-blue-600"
                };
            default:
                return {
                    label: "",
                    description: "",
                    icon: null,
                    color: ""
                };
        }
    };

    const selectedTypeInfo = adjustmentType ? getAdjustmentTypeInfo(adjustmentType as AdjustmentType) : null;

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <DollarSign className="h-5 w-5" />
                        Apply Manual Adjustment
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Adjustment Type */}
                    <div className="space-y-2">
                        <Label htmlFor="adjustmentType">Adjustment Type *</Label>
                        <Select value={adjustmentType} onValueChange={(value) => setAdjustmentType(value as AdjustmentType)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select adjustment type" />
                            </SelectTrigger>
                            <SelectContent>
                                {Object.values(AdjustmentType).map((type) => {
                                    const info = getAdjustmentTypeInfo(type);
                                    return (
                                        <SelectItem key={type} value={type}>
                                            <div className="flex items-center gap-2">
                                                {info.icon}
                                                <span>{info.label}</span>
                                            </div>
                                        </SelectItem>
                                    );
                                })}
                            </SelectContent>
                        </Select>

                        {selectedTypeInfo && (
                            <Card className="border-l-4 border-l-primary/50">
                                <CardContent className="pt-3 pb-3">
                                    <div className="flex items-start gap-2">
                                        {selectedTypeInfo.icon}
                                        <div>
                                            <p className={`font-medium ${selectedTypeInfo.color}`}>
                                                {selectedTypeInfo.label}
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                {selectedTypeInfo.description}
                                            </p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    {/* Amount */}
                    <div className="space-y-2">
                        <Label htmlFor="amount">Amount ($) *</Label>
                        <Input
                            id="amount"
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="0.00"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            required
                        />
                    </div>

                    {/* Reason */}
                    <div className="space-y-2">
                        <Label htmlFor="reason">Reason *</Label>
                        <Textarea
                            id="reason"
                            placeholder="Explain the reason for this adjustment..."
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            rows={3}
                            required
                        />
                    </div>

                    {/* Warning for penalties */}
                    {adjustmentType === AdjustmentType.PENALTY && (
                        <Card className="border-l-4 border-l-red-500 bg-red-50">
                            <CardContent className="pt-3 pb-3">
                                <div className="flex items-start gap-2">
                                    <AlertCircle className="h-4 w-4 text-red-500 mt-0.5" />
                                    <div>
                                        <p className="text-sm font-medium text-red-800">
                                            Penalty Adjustment
                                        </p>
                                        <p className="text-sm text-red-700">
                                            This will reduce the staff member's net pay. Ensure proper documentation and approval.
                                        </p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* Preview */}
                    {adjustmentType && amount && (
                        <Card className="bg-gray-50">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm">Adjustment Preview</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="flex justify-between items-center">
                                    <span className="text-sm font-medium">
                                        {selectedTypeInfo?.label}:
                                    </span>
                                    <span className={`font-semibold ${selectedTypeInfo?.color}`}>
                                        {(adjustmentType === AdjustmentType.BONUS || adjustmentType === AdjustmentType.ALLOWANCE) ? '+' : '-'}
                                        ${parseFloat(amount || "0").toFixed(2)}
                                    </span>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </form>

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={handleClose}>
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        onClick={handleSubmit}
                        disabled={applyAdjustmentMutation.isLoading || !adjustmentType || !amount || !reason}
                    >
                        {applyAdjustmentMutation.isLoading ? "Applying..." : "Apply Adjustment"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}