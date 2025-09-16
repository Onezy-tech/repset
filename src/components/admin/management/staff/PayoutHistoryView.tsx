"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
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
    ChevronLeft,
    ChevronRight,
    DollarSign,
    Download,
    Eye,
    Filter,
    History,
    Search,
    User
} from "lucide-react";
import { useState } from "react";
import { PayrollDetailModal } from "./PayrollDetailModal";

interface PayoutHistoryViewProps {
    gymId: string;
}

interface PayrollFilters {
    status?: PayrollStatus;
    staffId?: string;
    startDate?: string;
    endDate?: string;
    search?: string;
}

export function PayoutHistoryView({ gymId }: PayoutHistoryViewProps) {
    const [currentPage, setCurrentPage] = useState(1);
    const [filters, setFilters] = useState<PayrollFilters>({});
    const [selectedPayrollId, setSelectedPayrollId] = useState<string | null>(null);
    const [showDetailModal, setShowDetailModal] = useState(false);

    const pageSize = 20;

    // Get payroll records with pagination and filters
    const { data: payrollData, isLoading, refetch } = api.gym.enhancedStaff.getPayrollRecordsEnhanced.useQuery({
        gymId,
        filters: {
            status: filters.status,
            staffId: filters.staffId,
            startDate: filters.startDate ? new Date(filters.startDate) : undefined,
            endDate: filters.endDate ? new Date(filters.endDate) : undefined
        },
        pagination: {
            page: currentPage,
            limit: pageSize
        }
    });

    // Get staff members for filter dropdown
    const { data: staffMembers } = api.gym.enhancedStaff.getStaffProfiles.useQuery({
        gymId,
        filters: {}
    });

    const handleFilterChange = (key: keyof PayrollFilters, value: string | undefined) => {
        setFilters(prev => ({
            ...prev,
            [key]: value || undefined
        }));
        setCurrentPage(1); // Reset to first page when filters change
    };

    const clearFilters = () => {
        setFilters({});
        setCurrentPage(1);
    };

    const handleViewDetails = (payrollId: string) => {
        setSelectedPayrollId(payrollId);
        setShowDetailModal(true);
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
            month: 'short',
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

    const totalPages = payrollData?.data?.pagination?.totalPages || 1;
    const totalRecords = payrollData?.data?.pagination?.total || 0;

    // Calculate summary statistics for current view
    const currentRecords = payrollData?.data?.records || [];
    const summaryStats = {
        totalRecords: currentRecords.length,
        totalGrossPay: currentRecords.reduce((sum, record) => sum + (record.grossPay?.toNumber() || 0), 0),
        totalNetPay: currentRecords.reduce((sum, record) => sum + (record.netPay?.toNumber() || 0), 0),
        totalDeductions: currentRecords.reduce((sum, record) => sum + (record.totalDeductions?.toNumber() || 0), 0),
        paidRecords: currentRecords.filter(record => record.status === PayrollStatus.PAID).length
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                        <History className="h-6 w-6" />
                        Payout History
                    </h2>
                    <p className="text-muted-foreground">
                        View and manage historical payroll records and payments
                    </p>
                </div>
                <Button variant="outline" className="flex items-center gap-2">
                    <Download className="h-4 w-4" />
                    Export History
                </Button>
            </div>

            {/* Summary Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Records</CardTitle>
                        <History className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalRecords}</div>
                        <p className="text-xs text-muted-foreground">
                            {summaryStats.totalRecords} in current view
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
                            {formatCurrency(summaryStats.totalGrossPay)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Before deductions
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Net Pay</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">
                            {formatCurrency(summaryStats.totalNetPay)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            After deductions
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Paid Records</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{summaryStats.paidRecords}</div>
                        <p className="text-xs text-muted-foreground">
                            Out of {summaryStats.totalRecords} records
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Filters */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                        <Filter className="h-4 w-4" />
                        Filters
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                        {/* Search */}
                        <div className="space-y-2">
                            <Label htmlFor="search">Search</Label>
                            <div className="relative">
                                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    id="search"
                                    placeholder="Search staff..."
                                    value={filters.search || ""}
                                    onChange={(e) => handleFilterChange("search", e.target.value)}
                                    className="pl-8"
                                />
                            </div>
                        </div>

                        {/* Staff Filter */}
                        <div className="space-y-2">
                            <Label htmlFor="staff">Staff Member</Label>
                            <Select value={filters.staffId || ""} onValueChange={(value) => handleFilterChange("staffId", value)}>
                                <SelectTrigger>
                                    <SelectValue placeholder="All staff" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="">All staff</SelectItem>
                                    {staffMembers?.data?.staff?.map((staff) => (
                                        <SelectItem key={staff.id} value={staff.id}>
                                            {staff.user?.name || staff.user?.email || 'Unknown User'}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Status Filter */}
                        <div className="space-y-2">
                            <Label htmlFor="status">Status</Label>
                            <Select value={filters.status || ""} onValueChange={(value) => handleFilterChange("status", value)}>
                                <SelectTrigger>
                                    <SelectValue placeholder="All statuses" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="">All statuses</SelectItem>
                                    {Object.values(PayrollStatus).map((status) => (
                                        <SelectItem key={status} value={status}>
                                            {status.charAt(0) + status.slice(1).toLowerCase()}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Start Date */}
                        <div className="space-y-2">
                            <Label htmlFor="startDate">Start Date</Label>
                            <Input
                                id="startDate"
                                type="date"
                                value={filters.startDate || ""}
                                onChange={(e) => handleFilterChange("startDate", e.target.value)}
                            />
                        </div>

                        {/* End Date */}
                        <div className="space-y-2">
                            <Label htmlFor="endDate">End Date</Label>
                            <Input
                                id="endDate"
                                type="date"
                                value={filters.endDate || ""}
                                onChange={(e) => handleFilterChange("endDate", e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-2 mt-4">
                        <Button variant="outline" size="sm" onClick={clearFilters}>
                            Clear Filters
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => refetch()}>
                            Refresh
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Payroll Records Table */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <DollarSign className="h-5 w-5" />
                        Payroll Records
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex items-center justify-center h-32">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        </div>
                    ) : currentRecords.length === 0 ? (
                        <div className="text-center py-8">
                            <History className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-muted-foreground mb-2">
                                No Payroll Records Found
                            </h3>
                            <p className="text-sm text-muted-foreground">
                                No payroll records match your current filters.
                            </p>
                        </div>
                    ) : (
                        <>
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
                                            <TableHead>Pay Date</TableHead>
                                            <TableHead className="w-[100px]">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {currentRecords.map((record) => (
                                            <TableRow key={record.id}>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <User className="h-4 w-4 text-muted-foreground" />
                                                        <div>
                                                            <div className="font-medium">
                                                                {record.staff?.user?.name || "Unknown"}
                                                            </div>
                                                            <div className="text-sm text-muted-foreground">
                                                                {record.staff?.user?.email}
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
                                                        {formatCurrency(record.grossPay?.toNumber() || 0)}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="font-medium text-red-600">
                                                        -{formatCurrency(record.totalDeductions?.toNumber() || 0)}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="font-bold text-green-600">
                                                        {formatCurrency(record.netPay?.toNumber() || 0)}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    {getStatusBadge(record.status as PayrollStatus)}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="text-sm">
                                                        {formatDate(record.payDate)}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleViewDetails(record.id)}
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <div className="flex items-center justify-between mt-4">
                                    <div className="text-sm text-muted-foreground">
                                        Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, totalRecords)} of {totalRecords} records
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                            disabled={currentPage === 1}
                                        >
                                            <ChevronLeft className="h-4 w-4" />
                                            Previous
                                        </Button>
                                        <span className="text-sm">
                                            Page {currentPage} of {totalPages}
                                        </span>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                            disabled={currentPage === totalPages}
                                        >
                                            Next
                                            <ChevronRight className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </CardContent>
            </Card>

            {/* Detail Modal */}
            {showDetailModal && selectedPayrollId && (
                <PayrollDetailModal
                    gymId={gymId}
                    payrollId={selectedPayrollId}
                    isOpen={showDetailModal}
                    onClose={() => {
                        setShowDetailModal(false);
                        setSelectedPayrollId(null);
                    }}
                />
            )}
        </div>
    );
}