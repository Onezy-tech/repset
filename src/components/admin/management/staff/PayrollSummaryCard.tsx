"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { api } from "@/trpc";
import { PayrollStatus } from "@/types/enhanced-staff";
import {
    Calendar,
    DollarSign,
    PieChart,
    TrendingDown,
    TrendingUp,
    Users
} from "lucide-react";

interface PayrollSummaryCardProps {
    gymId: string;
    year: number;
    month: number;
}

export function PayrollSummaryCard({ gymId, year, month }: PayrollSummaryCardProps) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const { data: summary, isLoading } = api.gym.enhancedStaff.getPayrollSummary.useQuery({
        gymId,
        payPeriodStart: startDate,
        payPeriodEnd: endDate
    });

    const { data: records } = api.gym.enhancedStaff.getPayrollRecordsEnhanced.useQuery({
        gymId,
        filters: {
            startDate,
            endDate
        }
    });

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(amount);
    };

    const formatDate = (date: Date) => {
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long'
        });
    };

    const getStatusCounts = () => {
        if (!records?.data?.records) return {};

        return records.data.records.reduce((acc, record) => {
            acc[record.status] = (acc[record.status] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
    };

    const statusCounts = getStatusCounts();

    const getStatusBadge = (status: PayrollStatus, count: number) => {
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
                {config.label} ({count})
            </Badge>
        );
    };

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <PieChart className="h-5 w-5" />
                        Payroll Summary
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-center h-32">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (!summary?.data) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <PieChart className="h-5 w-5" />
                        Payroll Summary
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8">
                        <p className="text-muted-foreground">No payroll data available for this period.</p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-6">
            {/* Period Information */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Calendar className="h-5 w-5" />
                        Payroll Period: {formatDate(summary?.data?.payrollPeriod?.start)}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="text-center">
                            <div className="flex items-center justify-center mb-2">
                                <Users className="h-8 w-8 text-blue-500" />
                            </div>
                            <div className="text-2xl font-bold">{summary?.data?.totalStaff || 0}</div>
                            <p className="text-sm text-muted-foreground">Staff Members</p>
                        </div>

                        <div className="text-center">
                            <div className="flex items-center justify-center mb-2">
                                <TrendingUp className="h-8 w-8 text-green-500" />
                            </div>
                            <div className="text-2xl font-bold">{formatCurrency(summary?.data?.totalGrossPay || 0)}</div>
                            <p className="text-sm text-muted-foreground">Total Gross Pay</p>
                        </div>

                        <div className="text-center">
                            <div className="flex items-center justify-center mb-2">
                                <TrendingDown className="h-8 w-8 text-red-500" />
                            </div>
                            <div className="text-2xl font-bold">{formatCurrency(summary?.data?.totalDeductions || 0)}</div>
                            <p className="text-sm text-muted-foreground">Total Deductions</p>
                        </div>

                        <div className="text-center">
                            <div className="flex items-center justify-center mb-2">
                                <DollarSign className="h-8 w-8 text-green-600" />
                            </div>
                            <div className="text-2xl font-bold text-green-600">{formatCurrency(summary?.data?.totalNetPay || 0)}</div>
                            <p className="text-sm text-muted-foreground">Total Net Pay</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Status Breakdown */}
            <Card>
                <CardHeader>
                    <CardTitle>Payroll Status Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        <div className="flex flex-wrap gap-2">
                            {Object.entries(statusCounts).map(([status, count]) => (
                                <div key={status}>
                                    {getStatusBadge(status as PayrollStatus, count)}
                                </div>
                            ))}
                        </div>

                        {Object.keys(statusCounts).length === 0 && (
                            <p className="text-sm text-muted-foreground text-center py-4">
                                No payroll records found for this period.
                            </p>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Detailed Breakdown */}
            <Card>
                <CardHeader>
                    <CardTitle>Financial Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {/* Gross Pay Calculation */}
                        <div>
                            <h4 className="font-medium mb-2">Gross Pay Components</h4>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Total Gross Pay:</span>
                                    <span className="font-medium">{formatCurrency(summary?.data?.totalGrossPay || 0)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Average per Staff:</span>
                                    <span className="font-medium">
                                        {formatCurrency((summary?.data?.totalStaff || 0) > 0 ? (summary?.data?.totalGrossPay || 0) / (summary?.data?.totalStaff || 1) : 0)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <Separator />

                        {/* Deductions */}
                        <div>
                            <h4 className="font-medium mb-2">Deductions</h4>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Total Deductions:</span>
                                    <span className="font-medium text-red-600">-{formatCurrency(summary?.data?.totalDeductions || 0)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Deduction Rate:</span>
                                    <span className="font-medium">
                                        {(summary?.data?.totalGrossPay || 0) > 0
                                            ? (((summary?.data?.totalDeductions || 0) / (summary?.data?.totalGrossPay || 1)) * 100).toFixed(1)
                                            : 0}%
                                    </span>
                                </div>
                            </div>
                        </div>

                        <Separator />

                        {/* Net Pay */}
                        <div>
                            <h4 className="font-medium mb-2">Net Pay</h4>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Total Net Pay:</span>
                                    <span className="font-medium text-green-600">{formatCurrency(summary?.data?.totalNetPay || 0)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Average per Staff:</span>
                                    <span className="font-medium">
                                        {formatCurrency((summary?.data?.totalStaff || 0) > 0 ? (summary?.data?.totalNetPay || 0) / (summary?.data?.totalStaff || 1) : 0)}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Net Pay Rate:</span>
                                    <span className="font-medium">
                                        {(summary?.data?.totalGrossPay || 0) > 0
                                            ? (((summary?.data?.totalNetPay || 0) / (summary?.data?.totalGrossPay || 1)) * 100).toFixed(1)
                                            : 0}%
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}