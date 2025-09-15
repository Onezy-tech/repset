"use client";

import { PayoutHistoryView } from "@/components/admin/management/staff/PayoutHistoryView";
import { PayrollApprovalWorkflow } from "@/components/admin/management/staff/PayrollApprovalWorkflow";
import { PayrollCalculationModal } from "@/components/admin/management/staff/PayrollCalculationModal";
import { PayrollExportModal } from "@/components/admin/management/staff/PayrollExportModal";
import { PayrollRecordsTable } from "@/components/admin/management/staff/PayrollRecordsTable";
import { PayrollSummaryCard } from "@/components/admin/management/staff/PayrollSummaryCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/trpc";
import { PayrollStatus } from "@/types/enhanced-staff";
import {
    AlertCircle,
    Calculator,
    CheckCircle,
    Clock,
    DollarSign,
    Download,
    FileCheck,
    TrendingDown,
    TrendingUp,
    Users
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface PayrollDashboardProps {
    gymId: string;
}

export function PayrollDashboard({ gymId }: PayrollDashboardProps) {
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
    const [showCalculationModal, setShowCalculationModal] = useState(false);
    const [showExportModal, setShowExportModal] = useState(false);
    const [showApprovalWorkflow, setShowApprovalWorkflow] = useState(false);
    const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
    const [selectedPayrollId, setSelectedPayrollId] = useState<string | null>(null);

    // Get payroll statistics
    const { data: payrollStats, isLoading: statsLoading } = api.gym.enhancedStaff.getPayrollStats.useQuery({
        gymId,
        year: selectedYear,
        month: selectedMonth
    });

    // Get payroll records
    const { data: payrollRecords, isLoading: recordsLoading, refetch: refetchRecords } =
        api.gym.enhancedStaff.getPayrollRecordsEnhanced.useQuery({
            gymId,
            filters: {
                startDate: new Date(selectedYear, selectedMonth - 1, 1),
                endDate: new Date(selectedYear, selectedMonth, 0)
            }
        });

    // Generate monthly payroll mutation
    const generatePayrollMutation = api.gym.enhancedStaff.generateMonthlyPayroll.useMutation({
        onSuccess: () => {
            toast.success("Monthly payroll generated successfully");
            refetchRecords();
        },
        onError: (error) => {
            toast.error(error.message);
        }
    });

    // Bulk approve mutation
    const bulkApproveMutation = api.gym.enhancedStaff.bulkApprovePayroll.useMutation({
        onSuccess: (result) => {
            toast.success(`${result.updatedCount} payroll records approved`);
            refetchRecords();
        },
        onError: (error) => {
            toast.error(error.message);
        }
    });

    const handleGeneratePayroll = () => {
        generatePayrollMutation.mutate({
            gymId,
            year: selectedYear,
            month: selectedMonth
        });
    };

    const handleBulkApprove = () => {
        const calculatedRecords = payrollRecords?.data?.records?.filter(
            record => record.status === PayrollStatus.CALCULATED
        ) || [];

        if (calculatedRecords.length === 0) {
            toast.error("No calculated payroll records to approve");
            return;
        }

        bulkApproveMutation.mutate({
            gymId,
            payrollIds: calculatedRecords.map(record => record.id)
        });
    };

    const getStatusIcon = (status: PayrollStatus) => {
        switch (status) {
            case PayrollStatus.APPROVED:
                return <CheckCircle className="h-4 w-4 text-green-500" />;
            case PayrollStatus.CALCULATED:
                return <Calculator className="h-4 w-4 text-blue-500" />;
            case PayrollStatus.PAID:
                return <CheckCircle className="h-4 w-4 text-green-600" />;
            case PayrollStatus.DRAFT:
                return <Clock className="h-4 w-4 text-yellow-500" />;
            case PayrollStatus.DISPUTED:
                return <AlertCircle className="h-4 w-4 text-red-500" />;
            default:
                return <Clock className="h-4 w-4 text-gray-500" />;
        }
    };

    const getStatusColor = (status: PayrollStatus) => {
        switch (status) {
            case PayrollStatus.APPROVED:
                return "bg-green-100 text-green-800";
            case PayrollStatus.CALCULATED:
                return "bg-blue-100 text-blue-800";
            case PayrollStatus.PAID:
                return "bg-green-100 text-green-900";
            case PayrollStatus.DRAFT:
                return "bg-yellow-100 text-yellow-800";
            case PayrollStatus.DISPUTED:
                return "bg-red-100 text-red-800";
            default:
                return "bg-gray-100 text-gray-800";
        }
    };

    const currentMonth = payrollStats?.data?.currentMonth;
    const previousMonth = payrollStats?.data?.previousMonth;

    const calculatePercentageChange = (current: number, previous: number) => {
        if (previous === 0) return current > 0 ? 100 : 0;
        return ((current - previous) / previous) * 100;
    };

    const netPayChange = currentMonth && previousMonth
        ? calculatePercentageChange(currentMonth.totalNetPay, previousMonth.totalNetPay)
        : 0;

    const staffCountChange = currentMonth && previousMonth
        ? calculatePercentageChange(currentMonth.totalStaff, previousMonth.totalStaff)
        : 0;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Payroll Management</h2>
                    <p className="text-muted-foreground">
                        Manage staff payroll calculations and payments
                    </p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <Label htmlFor="year">Year:</Label>
                        <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
                            <SelectTrigger className="w-24">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i).map(year => (
                                    <SelectItem key={year} value={year.toString()}>
                                        {year}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="month">Month:</Label>
                        <Select value={selectedMonth.toString()} onValueChange={(value) => setSelectedMonth(parseInt(value))}>
                            <SelectTrigger className="w-32">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                                    <SelectItem key={month} value={month.toString()}>
                                        {new Date(2024, month - 1).toLocaleDateString('en-US', { month: 'long' })}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Staff</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {statsLoading ? "..." : currentMonth?.totalStaff || 0}
                        </div>
                        <p className="text-xs text-muted-foreground flex items-center">
                            {staffCountChange > 0 ? (
                                <TrendingUp className="h-3 w-3 mr-1 text-green-500" />
                            ) : staffCountChange < 0 ? (
                                <TrendingDown className="h-3 w-3 mr-1 text-red-500" />
                            ) : null}
                            {Math.abs(staffCountChange).toFixed(1)}% from last month
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Gross Pay</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            ${statsLoading ? "..." : (currentMonth?.totalGrossPay || 0).toLocaleString()}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Before deductions and adjustments
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Deductions</CardTitle>
                        <TrendingDown className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            ${statsLoading ? "..." : (currentMonth?.totalDeductions || 0).toLocaleString()}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Applied deduction policies
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Net Payroll</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            ${statsLoading ? "..." : (currentMonth?.totalNetPay || 0).toLocaleString()}
                        </div>
                        <p className="text-xs text-muted-foreground flex items-center">
                            {netPayChange > 0 ? (
                                <TrendingUp className="h-3 w-3 mr-1 text-green-500" />
                            ) : netPayChange < 0 ? (
                                <TrendingDown className="h-3 w-3 mr-1 text-red-500" />
                            ) : null}
                            {Math.abs(netPayChange).toFixed(1)}% from last month
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-4 flex-wrap">
                <Button
                    onClick={handleGeneratePayroll}
                    disabled={generatePayrollMutation.isLoading}
                    className="flex items-center gap-2"
                >
                    <Calculator className="h-4 w-4" />
                    {generatePayrollMutation.isLoading ? "Generating..." : "Generate Monthly Payroll"}
                </Button>

                <Button
                    variant="outline"
                    onClick={handleBulkApprove}
                    disabled={bulkApproveMutation.isLoading}
                    className="flex items-center gap-2"
                >
                    <CheckCircle className="h-4 w-4" />
                    {bulkApproveMutation.isLoading ? "Approving..." : "Bulk Approve"}
                </Button>

                <Button
                    variant="outline"
                    onClick={() => setShowCalculationModal(true)}
                    className="flex items-center gap-2"
                >
                    <Calculator className="h-4 w-4" />
                    Calculate Individual
                </Button>

                <Button
                    variant="outline"
                    onClick={() => setShowExportModal(true)}
                    className="flex items-center gap-2"
                >
                    <Download className="h-4 w-4" />
                    Export Data
                </Button>
            </div>

            {/* Payroll Records */}
            <Tabs defaultValue="records" className="space-y-4">
                <TabsList>
                    <TabsTrigger value="records">Current Period</TabsTrigger>
                    <TabsTrigger value="summary">Summary</TabsTrigger>
                    <TabsTrigger value="history">Payout History</TabsTrigger>
                    <TabsTrigger value="approval">Approval Workflow</TabsTrigger>
                </TabsList>


                <TabsContent value="records" className="space-y-4">
                    <PayrollRecordsTable
                        gymId={gymId}
                        records={payrollRecords?.data?.records?.map(record => ({
                            ...record,
                            basePay: record.basePay.toNumber(),
                            overtimePay: record.overtimePay.toNumber(),
                            leavePayments: record.leavePayments.toNumber(),
                            bonuses: record.bonuses.toNumber(),
                            grossPay: record.grossPay.toNumber(),
                            totalDeductions: record.totalDeductions.toNumber(),
                            netPay: record.netPay.toNumber(),
                            status: record.status as PayrollStatus
                        })) || []}
                        loading={recordsLoading}
                        onRefresh={refetchRecords}
                        onOpenApprovalWorkflow={(payrollId) => {
                            setSelectedPayrollId(payrollId);
                            setShowApprovalWorkflow(true);
                        }}
                    />
                </TabsContent>

                <TabsContent value="summary" className="space-y-4">
                    <PayrollSummaryCard
                        gymId={gymId}
                        year={selectedYear}
                        month={selectedMonth}
                    />
                </TabsContent>

                <TabsContent value="history" className="space-y-4">
                    <PayoutHistoryView gymId={gymId} />
                </TabsContent>

                <TabsContent value="approval" className="space-y-4">
                    <div className="space-y-4">
                        <div className="text-center py-8">
                            <FileCheck className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-muted-foreground mb-2">
                                Payroll Approval Workflow
                            </h3>
                            <p className="text-sm text-muted-foreground mb-4">
                                Select a payroll record from the Current Period tab to manage its approval workflow.
                            </p>
                            <Button
                                variant="outline"
                                onClick={() => {
                                    // Switch to records tab to select a payroll
                                    const tabsList = document.querySelector('[role="tablist"]');
                                    const recordsTab = tabsList?.querySelector('[value="records"]') as HTMLElement;
                                    recordsTab?.click();
                                }}
                            >
                                View Payroll Records
                            </Button>
                        </div>
                    </div>
                </TabsContent>
            </Tabs>

            {/* Calculation Modal */}
            {showCalculationModal && (
                <PayrollCalculationModal
                    gymId={gymId}
                    isOpen={showCalculationModal}
                    onClose={() => setShowCalculationModal(false)}
                    onSuccess={() => {
                        refetchRecords();
                        setShowCalculationModal(false);
                    }}
                />
            )}

            {/* Export Modal */}
            {showExportModal && (
                <PayrollExportModal
                    gymId={gymId}
                    isOpen={showExportModal}
                    onClose={() => setShowExportModal(false)}
                />
            )}

            {/* Approval Workflow Modal */}
            {showApprovalWorkflow && selectedPayrollId && (
                <PayrollApprovalWorkflow
                    gymId={gymId}
                    payrollId={selectedPayrollId}
                    isOpen={showApprovalWorkflow}
                    onClose={() => {
                        setShowApprovalWorkflow(false);
                        setSelectedPayrollId(null);
                    }}
                    onSuccess={() => {
                        refetchRecords();
                        setShowApprovalWorkflow(false);
                        setSelectedPayrollId(null);
                    }}
                />
            )}
        </div>
    );
}