"use client";
import React, { useState } from "react";
import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { api } from "@/trpc";
import { PaymentStatus } from "@prisma/client";
import { 
  Search, 
  Download, 
  RefreshCw, 
  TrendingUp, 
  TrendingDown,
  DollarSign,
  CreditCard,
  CheckCircle,
  Clock,
  XCircle,
  RotateCcw
} from "lucide-react";

interface GymPaymentsProps {
  gymId: string;
}

interface PaymentFilters {
  status?: PaymentStatus[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  minAmount?: number;
  maxAmount?: number;
  search?: string;
}

const statusConfig = {
  PENDING: { 
    label: "Pending", 
    variant: "secondary" as const, 
    icon: Clock,
    color: "text-yellow-600"
  },
  AUTHORIZED: { 
    label: "Authorized", 
    variant: "default" as const, 
    icon: CheckCircle,
    color: "text-blue-600"
  },
  CAPTURED: { 
    label: "Completed", 
    variant: "default" as const, 
    icon: CheckCircle,
    color: "text-green-600"
  },
  FAILED: { 
    label: "Failed", 
    variant: "destructive" as const, 
    icon: XCircle,
    color: "text-red-600"
  },
  REFUNDED: { 
    label: "Refunded", 
    variant: "outline" as const, 
    icon: RotateCcw,
    color: "text-gray-600"
  },
};

export const GymPayments: React.FC<GymPaymentsProps> = ({ gymId }) => {
  const [filters, setFilters] = useState<PaymentFilters>({});
  const [pagination, setPagination] = useState({ page: 1, limit: 20 });
  const [selectedPayment, setSelectedPayment] = useState<string | null>(null);
  const [refundDialog, setRefundDialog] = useState<{
    isOpen: boolean;
    paymentId: string | null;
    amount: number;
    maxAmount: number;
  }>({
    isOpen: false,
    paymentId: null,
    amount: 0,
    maxAmount: 0,
  });
  const [refundReason, setRefundReason] = useState("");

  // Fetch payments with filters and pagination
  const {
    data: paymentsData,
    isLoading: loadingPayments,
    refetch: refetchPayments,
  } = api.gym.payments.getPayments.useQuery({
    gymId,
    filters,
    pagination,
  });

  // Fetch analytics
  const {
    data: analyticsData,
    isLoading: loadingAnalytics,
  } = api.gym.payments.getAnalytics.useQuery({
    gymId,
    days: 30,
  });

  // Process refund mutation
  const processRefundMutation = api.gym.payments.processRefund.useMutation({
    onSuccess: () => {
      refetchPayments();
      setSelectedPayment(null);
    },
  });

  const payments = paymentsData?.payments || [];
  const paginationInfo = paymentsData?.pagination;
  const analytics = analyticsData;

  // Handle filter changes
  const handleFilterChange = (key: keyof PaymentFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 })); // Reset to first page
  };

  // Handle refund dialog
  const openRefundDialog = (paymentId: string, maxAmount: number) => {
    setRefundDialog({
      isOpen: true,
      paymentId,
      amount: maxAmount,
      maxAmount,
    });
    setRefundReason("");
  };

  const closeRefundDialog = () => {
    setRefundDialog({
      isOpen: false,
      paymentId: null,
      amount: 0,
      maxAmount: 0,
    });
    setRefundReason("");
  };

  // Handle refund
  const handleRefund = async () => {
    if (!refundDialog.paymentId) return;
    
    try {
      await processRefundMutation.mutateAsync({
        paymentId: refundDialog.paymentId,
        refundAmount: refundDialog.amount,
        reason: refundReason || "Admin refund",
      });
      closeRefundDialog();
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to process refund:", error);
    }
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount);
  };

  // Format date
  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Calculate growth percentage
  const getGrowthPercentage = (current: number, previous: number) => {
    if (previous === 0) return 0;
    return ((current - previous) / previous) * 100;
  };

  return (
    <div className="space-y-6">
      {/* Analytics Cards */}
      {analytics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(analytics.totalRevenue)}
                    </p>
                  </div>
                  <div className="p-3 bg-green-100 rounded-full">
                    <DollarSign className="h-6 w-6 text-green-600" />
                  </div>
                </div>
                <div className="flex items-center mt-2">
                  {analytics.revenueGrowth >= 0 ? (
                    <TrendingUp className="h-4 w-4 text-green-600 mr-1" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-red-600 mr-1" />
                  )}
                  <span className={`text-sm ${analytics.revenueGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {Math.abs(analytics.revenueGrowth).toFixed(1)}%
                  </span>
                  <span className="text-sm text-gray-500 ml-1">vs last month</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <div>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Monthly Revenue</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(analytics.monthlyRevenue)}
                    </p>
                  </div>
                  <div className="p-3 bg-blue-100 rounded-full">
                    <TrendingUp className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Transactions</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {analytics.totalTransactions.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 bg-purple-100 rounded-full">
                    <CreditCard className="h-6 w-6 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Avg Transaction</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(analytics.averageTransaction)}
                    </p>
                  </div>
                  <div className="p-3 bg-orange-100 rounded-full">
                    <DollarSign className="h-6 w-6 text-orange-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Filters and Actions */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <CardTitle className="text-xl font-semibold">Payment Transactions</CardTitle>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetchPayments()}
                disabled={loadingPayments}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${loadingPayments ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Filter Controls */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by payment ID, order ID, or user email..."
                  value={filters.search || ""}
                  onChange={(e) => handleFilterChange("search", e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select
              value={filters.status?.[0] || "all"}
              onValueChange={(value) => 
                handleFilterChange("status", value === "all" ? undefined : [value as PaymentStatus])
              }
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {Object.entries(statusConfig).map(([status, config]) => (
                  <SelectItem key={status} value={status}>
                    {config.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Payments Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Payment ID</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingPayments ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <div className="flex items-center justify-center">
                        <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                        Loading payments...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : payments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                      No payments found
                    </TableCell>
                  </TableRow>
                ) : (
                  payments.map((payment: any) => {
                    const statusInfo = statusConfig[payment.status as PaymentStatus];
                    const StatusIcon = statusInfo.icon;
                    
                    return (
                      <TableRow key={payment.id}>
                        <TableCell className="font-mono text-sm">
                          {payment.id.slice(-8)}
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{payment.user?.name || "Unknown"}</p>
                            <p className="text-sm text-gray-500">{payment.user?.email}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          {payment.gymSubscription?.plan?.name || "N/A"}
                        </TableCell>
                        <TableCell className="font-semibold">
                          {formatCurrency(payment.amount)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={statusInfo.variant} className="flex items-center gap-1 w-fit">
                            <StatusIcon className="h-3 w-3" />
                            {statusInfo.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">
                          {formatDate(payment.createdAt)}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            {payment.status === "CAPTURED" && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openRefundDialog(payment.id, payment.amount)}
                                disabled={processRefundMutation.isPending}
                              >
                                <RotateCcw className="h-3 w-3 mr-1" />
                                Refund
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {paginationInfo && paginationInfo.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-gray-500">
                Showing {((paginationInfo.page - 1) * paginationInfo.limit) + 1} to{" "}
                {Math.min(paginationInfo.page * paginationInfo.limit, paginationInfo.total)} of{" "}
                {paginationInfo.total} payments
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                  disabled={!paginationInfo.hasPrev}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                  disabled={!paginationInfo.hasNext}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment Methods Analytics */}
      {analytics?.paymentMethods && (
        <Card>
          <CardHeader>
            <CardTitle>Payment Methods</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics.paymentMethods.map((method, index) => (
                <div key={method.method} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-blue-500" style={{
                      backgroundColor: `hsl(${index * 60}, 70%, 50%)`
                    }} />
                    <span className="font-medium">{method.method}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatCurrency(method.amount)}</p>
                    <p className="text-sm text-gray-500">{method.count} transactions</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Refund Dialog */}
      <Dialog open={refundDialog.isOpen} onOpenChange={closeRefundDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Process Refund</DialogTitle>
            <DialogDescription>
              Enter the refund amount and reason. The maximum refund amount is {formatCurrency(refundDialog.maxAmount)}.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <label htmlFor="refund-amount" className="text-right">
                Amount
              </label>
              <Input
                id="refund-amount"
                type="number"
                value={refundDialog.amount}
                onChange={(e) => setRefundDialog(prev => ({ 
                  ...prev, 
                  amount: Math.min(Number(e.target.value), prev.maxAmount) 
                }))}
                max={refundDialog.maxAmount}
                min={0}
                step="0.01"
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <label htmlFor="refund-reason" className="text-right">
                Reason
              </label>
              <Input
                id="refund-reason"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Optional refund reason"
                className="col-span-3"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeRefundDialog}>
              Cancel
            </Button>
            <Button 
              onClick={handleRefund}
              disabled={processRefundMutation.isPending || refundDialog.amount <= 0}
            >
              {processRefundMutation.isPending ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Process Refund
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};