"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CreditCard,
  DollarSign,
  FileText,
  Check,
  Clock,
  X,
  RefreshCw,
  Download,
  Eye,
  RotateCcw,
  Plus,
  Settings,
  ChevronDown,
  Receipt,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  PaymentsSectionProps,
  PaymentTransaction,
  PaymentStatusFilter,
} from "@/types/member/payments";

/**
 * Format currency display
 */
const formatCurrency = (amount: number, currency: string = "INR") => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
  }).format(amount);
};

/**
 * Format date display
 */
const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

/**
 * Get status badge configuration
 */
const getStatusConfig = (status: PaymentTransaction['status']) => {
  switch (status) {
    case 'CAPTURED':
      return {
        icon: Check,
        color: 'text-green-400 bg-green-400/10 border-green-400/20',
        label: 'Captured'
      };
    case 'PENDING':
      return {
        icon: Clock,
        color: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20',
        label: 'Pending'
      };
    case 'FAILED':
      return {
        icon: X,
        color: 'text-red-400 bg-red-400/10 border-red-400/20',
        label: 'Failed'
      };
    case 'REFUNDED':
      return {
        icon: RefreshCw,
        color: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
        label: 'Refunded'
      };
    default:
      return {
        icon: Clock,
        color: 'text-gray-400 bg-gray-400/10 border-gray-400/20',
        label: 'Unknown'
      };
  }
};

/**
 * Status Badge Component
 */
const StatusBadge: React.FC<{ status: PaymentTransaction['status'] }> = ({ status }) => {
  const config = getStatusConfig(status);
  const Icon = config.icon;

  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border",
      config.color
    )}>
      <Icon className="h-3 w-3" />
      {config.label}
    </span>
  );
};

/**
 * Summary Card Component
 */
const SummaryCard: React.FC<{
  title: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  gradient: string;
  delay: number;
}> = ({ title, value, icon: Icon, gradient, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3, delay }}
    className={cn(
      "bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6",
      "relative overflow-hidden"
    )}
  >
    <div className={cn("absolute inset-0 opacity-10", gradient)} />
    <div className="relative z-10">
      <div className="flex items-center justify-between mb-4">
        <Icon className="h-8 w-8 text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-white mb-1">{value}</p>
        <p className="text-gray-400 text-sm">{title}</p>
      </div>
    </div>
  </motion.div>
);

/**
 * Empty State Component
 */
const EmptyState: React.FC = () => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="flex flex-col items-center justify-center py-16 text-center"
  >
    <Receipt className="h-16 w-16 text-gray-400 mb-6" />
    <h3 className="text-xl font-semibold text-white mb-2">No payments found</h3>
    <p className="text-gray-400 mb-8 max-w-md">
      You haven't made any payments yet. Your payment history will appear here once you make your first transaction.
    </p>
    <Button className="bg-red-600 hover:bg-red-700 text-white">
      <Plus className="h-4 w-4 mr-2" />
      Make Payment
    </Button>
  </motion.div>
);

/**
 * PaymentsSection component with summary cards and filterable table
 */
export const PaymentsSection: React.FC<PaymentsSectionProps> = ({
  payments = [],
  summary = {
    totalPaid: 0,
    pending: 0,
    totalTransactions: 0,
    currency: "INR"
  },
  isLoading = false,
  className,
}) => {
  const [statusFilter, setStatusFilter] = useState<PaymentStatusFilter>('ALL');

  // Filter payments based on status
  const filteredPayments = payments.filter(payment => 
    statusFilter === 'ALL' || payment.status === statusFilter
  );

  // Show loading state
  if (isLoading) {
    return (
      <div className={cn("space-y-6", className)}>
        {/* Summary Cards Loading */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 animate-pulse">
              <div className="space-y-4">
                <div className="h-8 w-8 bg-gray-700 rounded"></div>
                <div className="space-y-2">
                  <div className="h-8 bg-gray-700 rounded w-24"></div>
                  <div className="h-4 bg-gray-700 rounded w-32"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {/* Table Loading */}
        <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
          <div className="space-y-4">
            <div className="h-6 bg-gray-700 rounded w-48"></div>
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-16 bg-gray-700 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn("space-y-6", className)}
    >
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SummaryCard
          title="Total Paid"
          value={formatCurrency(summary.totalPaid, summary.currency)}
          icon={DollarSign}
          gradient="bg-gradient-to-br from-green-600 to-green-800"
          delay={0}
        />
        <SummaryCard
          title="Pending"
          value={formatCurrency(summary.pending, summary.currency)}
          icon={Clock}
          gradient="bg-gradient-to-br from-yellow-600 to-yellow-800"
          delay={0.1}
        />
        <SummaryCard
          title="Total Transactions"
          value={summary.totalTransactions.toString()}
          icon={CreditCard}
          gradient="bg-gradient-to-br from-blue-600 to-blue-800"
          delay={0.2}
        />
      </div>

      {/* Payments Table */}
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl overflow-hidden">
        {/* Header with Filter and Quick Actions */}
        <div className="p-6 border-b border-gray-800">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-xl font-semibold text-white mb-1">Payment History</h3>
              <p className="text-gray-400 text-sm">Track all your payment transactions</p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3">
              {/* Status Filter */}
              <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as PaymentStatusFilter)}>
                <SelectTrigger className="w-full sm:w-40 bg-gray-800 border-gray-700 text-white">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700">
                  <SelectItem value="ALL" className="text-white hover:bg-gray-700">All Status</SelectItem>
                  <SelectItem value="CAPTURED" className="text-white hover:bg-gray-700">Captured</SelectItem>
                  <SelectItem value="PENDING" className="text-white hover:bg-gray-700">Pending</SelectItem>
                  <SelectItem value="FAILED" className="text-white hover:bg-gray-700">Failed</SelectItem>
                  <SelectItem value="REFUNDED" className="text-white hover:bg-gray-700">Refunded</SelectItem>
                </SelectContent>
              </Select>

              {/* Quick Actions */}
              <div className="flex gap-2">
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button className="bg-red-600 hover:bg-red-700 text-white">
                    <Plus className="h-4 w-4 mr-2" />
                    Make Payment
                  </Button>
                </motion.div>
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button variant="outline" className="border-gray-600 text-gray-300 hover:bg-gray-800">
                    <Settings className="h-4 w-4 mr-2" />
                    Payment Methods
                  </Button>
                </motion.div>
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button variant="ghost" className="text-gray-400 hover:bg-gray-800 hover:text-white">
                    <Download className="h-4 w-4 mr-2" />
                    Download All
                  </Button>
                </motion.div>
              </div>
            </div>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          {filteredPayments.length === 0 ? (
            <EmptyState />
          ) : (
            <table className="w-full">
              <thead className="bg-gray-800/50">
                <tr>
                  <th className="text-left p-4 text-gray-300 font-medium">Date</th>
                  <th className="text-left p-4 text-gray-300 font-medium">Description</th>
                  <th className="text-left p-4 text-gray-300 font-medium">Amount</th>
                  <th className="text-left p-4 text-gray-300 font-medium">Status</th>
                  <th className="text-left p-4 text-gray-300 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {filteredPayments.map((payment, index) => (
                    <motion.tr
                      key={payment.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.2, delay: index * 0.05 }}
                      className="border-b border-gray-800 hover:bg-gray-800/30 transition-colors"
                    >
                      <td className="p-4">
                        <div>
                          <p className="text-white font-medium">{formatDate(payment.date)}</p>
                          <p className="text-gray-400 text-sm">{payment.provider}</p>
                        </div>
                      </td>
                      <td className="p-4">
                        <div>
                          <p className="text-white font-medium">{payment.planName}</p>
                          <p className="text-gray-400 text-sm">{payment.description}</p>
                        </div>
                      </td>
                      <td className="p-4">
                        <p className="text-white font-semibold">
                          {formatCurrency(payment.amount, payment.currency)}
                        </p>
                      </td>
                      <td className="p-4">
                        <StatusBadge status={payment.status} />
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-gray-700"
                              title="Download Receipt"
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          </motion.div>
                          <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-gray-700"
                              title="View Details"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </motion.div>
                          {payment.status === 'FAILED' && (
                            <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 w-8 p-0 text-red-400 hover:text-red-300 hover:bg-red-900/20"
                                title="Retry Payment"
                              >
                                <RotateCcw className="h-4 w-4" />
                              </Button>
                            </motion.div>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default PaymentsSection;