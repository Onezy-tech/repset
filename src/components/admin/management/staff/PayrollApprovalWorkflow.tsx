"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/trpc";
import { PayrollStatus } from "@/types/enhanced-staff";
import {
    AlertCircle,
    CheckCircle,
    Clock,
    DollarSign,
    FileText,
    User,
    XCircle
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface PayrollApprovalWorkflowProps {
    gymId: string;
    payrollId: string;
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export function PayrollApprovalWorkflow({
    gymId,
    payrollId,
    isOpen,
    onClose,
    onSuccess
}: PayrollApprovalWorkflowProps) {
    const [notes, setNotes] = useState("");
    const [selectedAction, setSelectedAction] = useState<PayrollStatus | null>(null);

    // Get payroll record details
    const { data: payrollRecord, isLoading } = api.gym.enhancedStaff.getPayrollRecord.useQuery({
        gymId,
        payrollId
    }, {
        enabled: isOpen
    });

    // Update payroll status mutation
    const updateStatusMutation = api.gym.enhancedStaff.updatePayrollStatus.useMutation({
        onSuccess: () => {
            toast.success("Payroll status updated successfully");
            onSuccess();
        },
        onError: (error) => {
            toast.error(error.message);
        }
    });

    const handleStatusUpdate = (status: PayrollStatus) => {
        updateStatusMutation.mutate({
            gymId,
            payrollId,
            status,
            notes: notes.trim() || undefined
        });
    };

    const handleClose = () => {
        setNotes("");
        setSelectedAction(null);
        onClose();
    };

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
            [PayrollStatus.DRAFT]: {
                label: "Draft",
                className: "bg-gray-100 text-gray-800",
                icon: <Clock className="h-3 w-3" />
            },
            [PayrollStatus.CALCULATED]: {
                label: "Calculated",
                className: "bg-blue-100 text-blue-800",
                icon: <FileText className="h-3 w-3" />
            },
            [PayrollStatus.APPROVED]: {
                label: "Approved",
                className: "bg-green-100 text-green-800",
                icon: <CheckCircle className="h-3 w-3" />
            },
            [PayrollStatus.PAID]: {
                label: "Paid",
                className: "bg-green-100 text-green-900",
                icon: <DollarSign className="h-3 w-3" />
            },
            [PayrollStatus.DISPUTED]: {
                label: "Disputed",
                className: "bg-red-100 text-red-800",
                icon: <AlertCircle className="h-3 w-3" />
            }
        };

        const config = statusConfig[status];
        return (
            <Badge className={`${config.className} flex items-center gap-1`}>
                {config.icon}
                {config.label}
            </Badge>
        );
    };

    const getAvailableActions = (currentStatus: PayrollStatus) => {
        const actions: { status: PayrollStatus; label: string; description: string; variant: "default" | "destructive" | "outline" }[] = [];

        switch (currentStatus) {
            case PayrollStatus.DRAFT:
            case PayrollStatus.CALCULATED:
                actions.push({
                    status: PayrollStatus.APPROVED,
                    label: "Approve Payroll",
                    description: "Approve this payroll for payment processing",
                    variant: "default"
                });
                actions.push({
                    status: PayrollStatus.DISPUTED,
                    label: "Mark as Disputed",
                    description: "Flag this payroll for review due to discrepancies",
                    variant: "destructive"
                });
                break;

            case PayrollStatus.APPROVED:
                actions.push({
                    status: PayrollStatus.PAID,
                    label: "Mark as Paid",
                    description: "Confirm that payment has been processed",
                    variant: "default"
                });
                actions.push({
                    status: PayrollStatus.DISPUTED,
                    label: "Mark as Disputed",
                    description: "Flag this payroll for review due to discrepancies",
                    variant: "destructive"
                });
                break;

            case PayrollStatus.DISPUTED:
                actions.push({
                    status: PayrollStatus.CALCULATED,
                    label: "Return to Calculated",
                    description: "Resolve dispute and return to calculated status",
                    variant: "outline"
                });
                break;

            case PayrollStatus.PAID:
                // No actions available for paid payroll
                break;
        }

        return actions;
    };

    const getWorkflowSteps = (currentStatus: PayrollStatus) => {
        const steps = [
            { status: PayrollStatus.DRAFT, label: "Draft", completed: true },
            { status: PayrollStatus.CALCULATED, label: "Calculated", completed: false },
            { status: PayrollStatus.APPROVED, label: "Approved", completed: false },
            { status: PayrollStatus.PAID, label: "Paid", completed: false }
        ];

        const statusOrder = [PayrollStatus.DRAFT, PayrollStatus.CALCULATED, PayrollStatus.APPROVED, PayrollStatus.PAID];
        const currentIndex = statusOrder.indexOf(currentStatus);

        return steps.map((step, index) => ({
            ...step,
            completed: index <= currentIndex,
            current: index === currentIndex,
            disputed: currentStatus === PayrollStatus.DISPUTED && index === currentIndex
        }));
    };

    if (isLoading) {
        return (
            <Dialog open={isOpen} onOpenChange={handleClose}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Payroll Approval Workflow</DialogTitle>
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
            <Dialog open={isOpen} onOpenChange={handleClose}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Payroll Approval Workflow</DialogTitle>
                    </DialogHeader>
                    <div className="text-center py-8">
                        <p className="text-muted-foreground">Payroll record not found.</p>
                    </div>
                </DialogContent>
            </Dialog>
        );
    }

    const currentStatus = payrollRecord.data.status as PayrollStatus;
    const availableActions = getAvailableActions(currentStatus);
    const workflowSteps = getWorkflowSteps(currentStatus);

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <CheckCircle className="h-5 w-5" />
                        Payroll Approval Workflow
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-6">
                    {/* Payroll Summary */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-medium flex items-center gap-2">
                                <User className="h-4 w-4" />
                                Payroll Summary
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm text-muted-foreground">Staff Member</p>
                                    <p className="font-medium">{payrollRecord.data?.staff?.user?.name || "Unknown"}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-muted-foreground">Pay Period</p>
                                    <p className="font-medium">
                                        {formatDate(payrollRecord.payPeriodStart)} - {formatDate(payrollRecord.payPeriodEnd)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-sm text-muted-foreground">Net Pay</p>
                                    <p className="font-bold text-green-600">
                                        {formatCurrency(payrollRecord.data?.netPay?.toNumber() || 0)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-sm text-muted-foreground">Current Status</p>
                                    <div className="mt-1">
                                        {getStatusBadge(currentStatus)}
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Workflow Progress */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-medium">Workflow Progress</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center justify-between">
                                {workflowSteps.map((step, index) => (
                                    <div key={step.status} className="flex items-center">
                                        <div className="flex flex-col items-center">
                                            <div className={`
                                                w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium
                                                ${step.completed
                                                    ? step.disputed
                                                        ? 'bg-red-500 text-white'
                                                        : 'bg-green-500 text-white'
                                                    : step.current
                                                        ? 'bg-blue-500 text-white'
                                                        : 'bg-gray-200 text-gray-600'
                                                }
                                            `}>
                                                {step.disputed ? (
                                                    <XCircle className="h-4 w-4" />
                                                ) : step.completed ? (
                                                    <CheckCircle className="h-4 w-4" />
                                                ) : (
                                                    index + 1
                                                )}
                                            </div>
                                            <p className={`
                                                text-xs mt-1 text-center
                                                ${step.current ? 'font-medium' : 'text-muted-foreground'}
                                            `}>
                                                {step.label}
                                            </p>
                                        </div>
                                        {index < workflowSteps.length - 1 && (
                                            <div className={`
                                                w-16 h-0.5 mx-2
                                                ${step.completed ? 'bg-green-500' : 'bg-gray-200'}
                                            `} />
                                        )}
                                    </div>
                                ))}
                            </div>

                            {currentStatus === PayrollStatus.DISPUTED && (
                                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
                                    <div className="flex items-center gap-2">
                                        <AlertCircle className="h-4 w-4 text-red-500" />
                                        <p className="text-sm font-medium text-red-800">Payroll Disputed</p>
                                    </div>
                                    <p className="text-sm text-red-700 mt-1">
                                        This payroll has been flagged for review. Please resolve any issues before proceeding.
                                    </p>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Available Actions */}
                    {availableActions.length > 0 && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-sm font-medium">Available Actions</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-3">
                                    {availableActions.map((action) => (
                                        <div key={action.status} className="flex items-center justify-between p-3 border rounded-md">
                                            <div>
                                                <p className="font-medium">{action.label}</p>
                                                <p className="text-sm text-muted-foreground">{action.description}</p>
                                            </div>
                                            <Button
                                                variant={action.variant}
                                                size="sm"
                                                onClick={() => setSelectedAction(action.status)}
                                                disabled={updateStatusMutation.isLoading}
                                            >
                                                {action.label}
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* Notes Section */}
                    {selectedAction && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-sm font-medium">Add Notes (Optional)</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <Textarea
                                    placeholder="Add any notes or comments about this action..."
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    rows={3}
                                />
                            </CardContent>
                        </Card>
                    )}

                    {/* Confirmation */}
                    {selectedAction && (
                        <Card className="border-2 border-primary/20">
                            <CardContent className="pt-6">
                                <div className="flex items-center gap-2 mb-2">
                                    <AlertCircle className="h-4 w-4 text-primary" />
                                    <p className="font-medium">Confirm Action</p>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    You are about to change the payroll status to{" "}
                                    <span className="font-medium">{selectedAction}</span>.
                                    This action will be recorded in the payroll history.
                                </p>
                            </CardContent>
                        </Card>
                    )}
                </div>

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={handleClose}>
                        Cancel
                    </Button>
                    {selectedAction && (
                        <Button
                            onClick={() => handleStatusUpdate(selectedAction)}
                            disabled={updateStatusMutation.isLoading}
                        >
                            {updateStatusMutation.isLoading ? "Processing..." : "Confirm Action"}
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}