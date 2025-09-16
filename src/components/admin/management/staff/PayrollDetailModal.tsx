"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { api } from "@/trpc";
import { AdjustmentType, PayrollStatus } from "@/types/enhanced-staff";
import {
    Calendar,
    Clock,
    DollarSign,
    Minus,
    Plus,
    TrendingDown,
    TrendingUp,
    User
} from "lucide-react";

interface PayrollDetailModalProps {
    gymId: string;
    payrollId: string;
    isOpen: boolean;
    onClose: () => void;
}

export function PayrollDetailModal({
    gymId,
    payrollId,
    isOpen,
    onClose
}: PayrollDetailModalProps) {
    const { data: payrollRecord, isLoading } = api.gym.enhancedStaff.getPayrollRecord.useQuery({
        gymId,
        payrollId
    }, {
        enabled: isOpen
    });

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(amount);
    };

    const formatDate = (date: Date | string) => {
        return new Date(date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    const getStatusBadge = (status: PayrollStatus) => {
        const statusConfig = {
            [PayrollStatus.DRAFT]: { label: "Draft", className: "bg-gray-100 text-gray-800" },
            [PayrollStatus.CALCULATED]: { label: "Calculated", className: "bg-blue-100 text-blue-800" },
            [PayrollStatus.APPROVED]: { label: "Approved", className: "bg-green-100 text-green-800" },
            [PayrollStatus.PAID]: { label: "Paid", className: "bg-green-100 text-green-900" },
            [PayrollStatus.DISPUTED]: { label: "Disputed", className: "bg-red-100 text-red-800" }
        };

        const config = statusConfig[status];
        return (
            <Badge className={config.className}>
                {config.label}
            </Badge>
        );
    };

    const getAdjustmentIcon = (type: AdjustmentType) => {
        switch (type) {
            case AdjustmentType.BONUS:
            case AdjustmentType.ALLOWANCE:
                return <Plus className="h-4 w-4 text-green-500" />;
            case AdjustmentType.PENALTY:
                return <Minus className="h-4 w-4 text-red-500" />;
            case AdjustmentType.CORRECTION:
                return <TrendingUp className="h-4 w-4 text-blue-500" />;
            default:
                return <DollarSign className="h-4 w-4 text-gray-500" />;
        }
    };

    if (isLoading) {
        return (
            <Dialog open={isOpen} onOpenChange={onClose}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Payroll Details</DialogTitle>
                    </DialogHeader>
                    <div className="flex items-center justify-center h-32">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>
                </DialogContent>
            </Dialog>
        );
    }

    if (!payrollRecord?.data) {
        return (
            <Dialog open={isOpen} onOpenChange={onClose}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Payroll Details</DialogTitle>
                    </DialogHeader>
                    <div className="text-center py-8">
                        <p className="text-muted-foreground">Payroll record not found.</p>
                    </div>
                </DialogContent>
            </Dialog>
        );
    }

    const deductions = Array.isArray(payrollRecord.data?.deductions)
        ? payrollRecord.data.deductions
        : [];

    const manualAdjustments = Array.isArray(payrollRecord.data?.manualAdjustments)
        ? payrollRecord.data.manualAdjustments
        : [];

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <DollarSign className="h-5 w-5" />
                        Payroll Details - {payrollRecord.data?.staff?.user?.name || "Unknown"}
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-6">
                    {/* Header Information */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium flex items-center gap-2">
                                    <User className="h-4 w-4" />
                                    Staff Information
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-1">
                                    <p className="font-medium">{payrollRecord.data?.staff?.user?.name || "Unknown"}</p>
                                    <p className="text-sm text-muted-foreground">{payrollRecord.data?.staff?.user?.email}</p>
                                    <div className="mt-2">
                                        {getStatusBadge(payrollRecord.data?.status as PayrollStatus)}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium flex items-center gap-2">
                                    <Calendar className="h-4 w-4" />
                                    Pay Period
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-1">
                                    <p className="text-sm">
                                        <span className="font-medium">Start:</span> {formatDate(payrollRecord.payPeriodStart)}
                                    </p>
                                    <p className="text-sm">
                                        <span className="font-medium">End:</span> {formatDate(payrollRecord.payPeriodEnd)}
                                    </p>
                                    <p className="text-sm">
                                        <span className="font-medium">Pay Date:</span> {formatDate(payrollRecord.payDate)}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium flex items-center gap-2">
                                    <DollarSign className="h-4 w-4" />
                                    Net Pay
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-green-600">
                                    {formatCurrency(payrollRecord.data?.netPay?.toNumber() || 0)}
                                </div>
                                <p className="text-xs text-muted-foreground mt-1">
                                    Final amount after all calculations
                                </p>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Pay Breakdown */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <TrendingUp className="h-5 w-5" />
                                Pay Breakdown
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                <div className="space-y-2">
                                    <p className="text-sm font-medium text-muted-foreground">Base Pay</p>
                                    <p className="text-lg font-semibold">{formatCurrency(payrollRecord.data?.basePay?.toNumber() || 0)}</p>
                                </div>

                                {(payrollRecord.data?.overtimePay?.toNumber() || 0) > 0 && (
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium text-muted-foreground">Overtime Pay</p>
                                        <p className="text-lg font-semibold text-blue-600">
                                            {formatCurrency(payrollRecord.data?.overtimePay?.toNumber() || 0)}
                                        </p>
                                    </div>
                                )}

                                {(payrollRecord.data?.leavePayments?.toNumber() || 0) > 0 && (
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium text-muted-foreground">Leave Payments</p>
                                        <p className="text-lg font-semibold text-green-600">
                                            {formatCurrency(payrollRecord.data?.leavePayments?.toNumber() || 0)}
                                        </p>
                                    </div>
                                )}

                                {(payrollRecord.data?.bonuses?.toNumber() || 0) > 0 && (
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium text-muted-foreground">Bonuses</p>
                                        <p className="text-lg font-semibold text-green-600">
                                            {formatCurrency(payrollRecord.data?.bonuses?.toNumber() || 0)}
                                        </p>
                                    </div>
                                )}
                            </div>

                            <Separator className="my-4" />

                            <div className="flex justify-between items-center">
                                <span className="font-medium">Gross Pay:</span>
                                <span className="text-lg font-semibold">{formatCurrency(payrollRecord.data?.grossPay?.toNumber() || 0)}</span>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Deductions */}
                    {deductions.length > 0 && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <TrendingDown className="h-5 w-5" />
                                    Deductions
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-3">
                                    {deductions.map((deduction: any, index: number) => (
                                        <div key={index} className="flex justify-between items-center py-2 border-b border-gray-100 last:border-b-0">
                                            <div>
                                                <p className="font-medium">{deduction.name}</p>
                                                {deduction.description && (
                                                    <p className="text-sm text-muted-foreground">{deduction.description}</p>
                                                )}
                                            </div>
                                            <span className="font-semibold text-red-600">
                                                -{formatCurrency(deduction.amount)}
                                            </span>
                                        </div>
                                    ))}

                                    <Separator />

                                    <div className="flex justify-between items-center font-semibold">
                                        <span>Total Deductions:</span>
                                        <span className="text-red-600">-{formatCurrency(payrollRecord.data?.totalDeductions?.toNumber() || 0)}</span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* Manual Adjustments */}
                    {manualAdjustments.length > 0 && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Clock className="h-5 w-5" />
                                    Manual Adjustments
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-3">
                                    {manualAdjustments.map((adjustment: any) => (
                                        <div key={adjustment.id} className="flex justify-between items-center py-2 border-b border-gray-100 last:border-b-0">
                                            <div className="flex items-center gap-2">
                                                {getAdjustmentIcon(adjustment.type)}
                                                <div>
                                                    <p className="font-medium capitalize">
                                                        {adjustment.type.toLowerCase().replace('_', ' ')}
                                                    </p>
                                                    <p className="text-sm text-muted-foreground">{adjustment.reason}</p>
                                                    <p className="text-xs text-muted-foreground">
                                                        Adjusted by {adjustment.adjustedBy} on {formatDate(adjustment.adjustedAt)}
                                                    </p>
                                                </div>
                                            </div>
                                            <span className={`font-semibold ${adjustment.type === AdjustmentType.BONUS || adjustment.type === AdjustmentType.ALLOWANCE
                                                ? 'text-green-600'
                                                : 'text-red-600'
                                                }`}>
                                                {adjustment.type === AdjustmentType.BONUS || adjustment.type === AdjustmentType.ALLOWANCE ? '+' : '-'}
                                                {formatCurrency(adjustment.amount)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* Final Calculation */}
                    <Card className="border-2 border-primary/20">
                        <CardContent className="pt-6">
                            <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <span>Gross Pay:</span>
                                    <span>{formatCurrency(payrollRecord.data?.grossPay?.toNumber() || 0)}</span>
                                </div>

                                <div className="flex justify-between items-center">
                                    <span>Total Deductions:</span>
                                    <span className="text-red-600">-{formatCurrency(payrollRecord.data?.totalDeductions?.toNumber() || 0)}</span>
                                </div>

                                {manualAdjustments.length > 0 && (
                                    <div className="flex justify-between items-center">
                                        <span>Manual Adjustments:</span>
                                        <span className={
                                            manualAdjustments.reduce((sum: number, adj: any) =>
                                                adj.type === AdjustmentType.BONUS || adj.type === AdjustmentType.ALLOWANCE
                                                    ? sum + adj.amount
                                                    : sum - adj.amount, 0
                                            ) >= 0 ? 'text-green-600' : 'text-red-600'
                                        }>
                                            {manualAdjustments.reduce((sum: number, adj: any) =>
                                                adj.type === AdjustmentType.BONUS || adj.type === AdjustmentType.ALLOWANCE
                                                    ? sum + adj.amount
                                                    : sum - adj.amount, 0
                                            ) >= 0 ? '+' : ''}
                                            {formatCurrency(Math.abs(manualAdjustments.reduce((sum: number, adj: any) =>
                                                adj.type === AdjustmentType.BONUS || adj.type === AdjustmentType.ALLOWANCE
                                                    ? sum + adj.amount
                                                    : sum - adj.amount, 0
                                            )))}
                                        </span>
                                    </div>
                                )}

                                <Separator />

                                <div className="flex justify-between items-center text-lg font-bold">
                                    <span>Net Pay:</span>
                                    <span className="text-green-600">{formatCurrency(payrollRecord.data?.netPay?.toNumber() || 0)}</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Notes */}
                    {payrollRecord.notes && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-sm font-medium">Notes</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm text-muted-foreground">{payrollRecord.notes}</p>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}