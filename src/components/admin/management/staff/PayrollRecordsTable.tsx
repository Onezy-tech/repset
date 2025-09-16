"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { api } from "@/trpc";
import { PayrollStatus } from "@/types/enhanced-staff";
import {
    Calendar,
    CheckCircle,
    DollarSign,
    Edit,
    Eye,
    FileCheck,
    MoreHorizontal,
    User,
    XCircle
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ManualAdjustmentModal } from "./ManualAdjustmentModal";
import { PayrollDetailModal } from "./PayrollDetailModal";

interface PayrollRecord {
    id: string;
    staffId: string;
    payPeriodStart: Date;
    payPeriodEnd: Date;
    payDate: Date;
    basePay: number;
    overtimePay: number;
    leavePayments: number;
    bonuses: number;
    grossPay: number;
    totalDeductions: number;
    netPay: number;
    status: PayrollStatus;
    staff: {
        user: {
            name: string | null;
            email: string;
        };
    };
}

interface PayrollRecordsTableProps {
    gymId: string;
    records: PayrollRecord[];
    loading: boolean;
    onRefresh: () => void;
    onOpenApprovalWorkflow?: (payrollId: string) => void;
}

export function PayrollRecordsTable({
    gymId,
    records,
    loading,
    onRefresh,
    onOpenApprovalWorkflow
}: PayrollRecordsTableProps) {
    const [selectedRecord, setSelectedRecord] = useState<PayrollRecord | null>(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);

    // Update payroll status mutation
    const updateStatusMutation = api.gym.enhancedStaff.updatePayrollStatus.useMutation({
        onSuccess: () => {
            toast.success("Payroll status updated successfully");
            onRefresh();
        },
        onError: (error) => {
            toast.error(error.message);
        }
    });

    const handleStatusUpdate = (recordId: string, status: PayrollStatus) => {
        updateStatusMutation.mutate({
            gymId,
            payrollId: recordId,
            status
        });
    };

    const handleViewDetails = (record: PayrollRecord) => {
        setSelectedRecord(record);
        setShowDetailModal(true);
    };

    const handleEditAdjustments = (record: PayrollRecord) => {
        setSelectedRecord(record);
        setShowAdjustmentModal(true);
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

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(amount);
    };

    const formatDate = (date: Date) => {
        return new Date(date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    if (loading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Payroll Records</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-center h-32">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (records.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Payroll Records</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8">
                        <DollarSign className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-muted-foreground mb-2">
                            No Payroll Records
                        </h3>
                        <p className="text-sm text-muted-foreground">
                            Generate monthly payroll to see records here.
                        </p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <>
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <DollarSign className="h-5 w-5" />
                        Payroll Records ({records.length})
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Staff Member</TableHead>
                                    <TableHead>Pay Period</TableHead>
                                    <TableHead>Gross Pay</TableHead>
                                    <TableHead>Deductions</TableHead>
                                    <TableHead>Net Pay</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="w-[100px]">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {records.map((record) => (
                                    <TableRow key={record.id}>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <User className="h-4 w-4 text-muted-foreground" />
                                                <div>
                                                    <div className="font-medium">
                                                        {record.staff.user.name || "Unknown"}
                                                    </div>
                                                    <div className="text-sm text-muted-foreground">
                                                        {record.staff.user.email}
                                                    </div>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <Calendar className="h-4 w-4 text-muted-foreground" />
                                                <div className="text-sm">
                                                    {formatDate(record.payPeriodStart)} - {formatDate(record.payPeriodEnd)}
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="font-medium">
                                                {formatCurrency(record.grossPay)}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                Base: {formatCurrency(record.basePay)}
                                                {record.overtimePay > 0 && ` + OT: ${formatCurrency(record.overtimePay)}`}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="font-medium text-red-600">
                                                -{formatCurrency(record.totalDeductions)}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="font-bold text-green-600">
                                                {formatCurrency(record.netPay)}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {getStatusBadge(record.status)}
                                        </TableCell>
                                        <TableCell>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => handleViewDetails(record)}>
                                                        <Eye className="mr-2 h-4 w-4" />
                                                        View Details
                                                    </DropdownMenuItem>

                                                    {onOpenApprovalWorkflow && (
                                                        <DropdownMenuItem onClick={() => onOpenApprovalWorkflow(record.id)}>
                                                            <FileCheck className="mr-2 h-4 w-4" />
                                                            Approval Workflow
                                                        </DropdownMenuItem>
                                                    )}

                                                    {record.status !== PayrollStatus.PAID && (
                                                        <DropdownMenuItem onClick={() => handleEditAdjustments(record)}>
                                                            <Edit className="mr-2 h-4 w-4" />
                                                            Edit Adjustments
                                                        </DropdownMenuItem>
                                                    )}

                                                    {record.status === PayrollStatus.CALCULATED && (
                                                        <DropdownMenuItem
                                                            onClick={() => handleStatusUpdate(record.id, PayrollStatus.APPROVED)}
                                                        >
                                                            <CheckCircle className="mr-2 h-4 w-4" />
                                                            Approve
                                                        </DropdownMenuItem>
                                                    )}

                                                    {record.status === PayrollStatus.APPROVED && (
                                                        <DropdownMenuItem
                                                            onClick={() => handleStatusUpdate(record.id, PayrollStatus.PAID)}
                                                        >
                                                            <DollarSign className="mr-2 h-4 w-4" />
                                                            Mark as Paid
                                                        </DropdownMenuItem>
                                                    )}

                                                    {(record.status === PayrollStatus.CALCULATED || record.status === PayrollStatus.APPROVED) && (
                                                        <DropdownMenuItem
                                                            onClick={() => handleStatusUpdate(record.id, PayrollStatus.DISPUTED)}
                                                            className="text-red-600"
                                                        >
                                                            <XCircle className="mr-2 h-4 w-4" />
                                                            Mark as Disputed
                                                        </DropdownMenuItem>
                                                    )}
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            {/* Detail Modal */}
            {showDetailModal && selectedRecord && (
                <PayrollDetailModal
                    gymId={gymId}
                    payrollId={selectedRecord.id}
                    isOpen={showDetailModal}
                    onClose={() => {
                        setShowDetailModal(false);
                        setSelectedRecord(null);
                    }}
                />
            )}

            {/* Manual Adjustment Modal */}
            {showAdjustmentModal && selectedRecord && (
                <ManualAdjustmentModal
                    gymId={gymId}
                    payrollId={selectedRecord.id}
                    isOpen={showAdjustmentModal}
                    onClose={() => {
                        setShowAdjustmentModal(false);
                        setSelectedRecord(null);
                    }}
                    onSuccess={() => {
                        onRefresh();
                        setShowAdjustmentModal(false);
                        setSelectedRecord(null);
                    }}
                />
            )}
        </>
    );
}