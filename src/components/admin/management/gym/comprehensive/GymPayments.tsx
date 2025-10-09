"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  useGymPayments,
  useGymPaymentStats,
  useProcessRefund,
  PaymentFilters,
} from "@/hooks/useGymPayments";
import PaymentRowSkeleton from "@/components/ui/skeletons/PaymentRowSkeleton";
import StatCardSkeleton from "@/components/ui/skeletons/StatCardSkeleton";
import { ErrorDisplay } from "@/components/ui/error-states";
import PaymentsEmptyState from "@/components/ui/error-states/PaymentsEmptyState";
import ConfirmationDialog from "@/components/ui/dialogs/ConfirmationDialog";
import { PaymentStatus } from "@prisma/client";
import { useGymCacheInvalidation } from "@/hooks/useGymCacheInvalidation";
import { usePaymentRealTimeUpdates } from "@/hooks/usePaymentRealTimeUpdates";
import { useToast } from "@/hooks/useToast";
import { ToastContainer } from "@/components/ui/toast";

/* Small UI helpers */
const Chip = ({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) => (
  <span
    className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ring-white/5 ${className}`}
  >
    {children}
  </span>
);

const StatTile = ({
  icon,
  accent,
  label,
  value,
}: {
  icon: string;
  accent: string;
  label: string;
  value: React.ReactNode;
}) => (
  <div className="rounded-2xl bg-gray-900/50 p-4 ring-1 ring-inset ring-white/5">
    <div className="flex items-center gap-3">
      <div
        className={`flex h-9 w-9 items-center justify-center rounded-lg bg-${accent}-500/15 text-${accent}-400`}
      >
        <i className={icon} />
      </div>
      <div className="min-w-0">
        <div className="text-base font-semibold text-white">{value}</div>
        <div className="text-xs text-gray-400">{label}</div>
      </div>
    </div>
  </div>
);

interface GymPaymentsProps {
  gymId: string;
}

interface Payment {
  id: string;
  amount: number;
  status: PaymentStatus;
  createdAt: string;
  providerOrderId: string;
  user?: { id: string; name: string | null; email: string } | null;
  gymSubscription?: {
    plan: { id: string; name: string; price: number };
    memberProfile?: {
      user: { id: string; name: string | null; email: string };
    } | null;
  } | null;
}

export default function GymPayments({ gymId }: GymPaymentsProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterMethod, setFilterMethod] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [refundDialog, setRefundDialog] = useState<{
    isOpen: boolean;
    paymentId: string;
    amount: number;
    memberName: string;
  }>({
    isOpen: false,
    paymentId: "",
    amount: 0,
    memberName: "",
  });

  const filters: PaymentFilters = { searchTerm, filterStatus, filterMethod };

  const {
    data: paymentsData,
    isLoading: paymentsLoading,
    error: paymentsError,
    refetch: refetchPayments,
  } = useGymPayments(gymId, filters, { page: currentPage, limit: 20 });

  const {
    data: analyticsData,
    isLoading: analyticsLoading,
    error: analyticsError,
  } = useGymPaymentStats(gymId, 30);

  const processRefundMutation = useProcessRefund(gymId);
  const { invalidatePaymentData } = useGymCacheInvalidation();
  
  // Set up real-time updates for payment data
  const { refetchNow, forceRefetch } = usePaymentRealTimeUpdates({
    gymId,
    enabled: true,
    refetchInterval: 2 * 60 * 1000, // 2 minutes
  });

  // Toast notifications
  const { toasts, removeToast, success, error } = useToast();

  const payments = paymentsData?.payments || [];
  const pagination = paymentsData?.pagination;
  const analytics = analyticsData;

  /* ================= helpers ================= */
  const getStatusColor = (s: PaymentStatus) =>
    s === "CAPTURED"
      ? "bg-green-500/15 text-green-400 ring-green-500/25"
      : s === "PENDING" || s === "AUTHORIZED"
      ? "bg-yellow-500/15 text-yellow-300 ring-yellow-500/25"
      : s === "FAILED"
      ? "bg-red-500/15 text-red-400 ring-red-500/25"
      : s === "REFUNDED"
      ? "bg-purple-500/15 text-purple-300 ring-purple-500/25"
      : "bg-gray-500/15 text-gray-300 ring-gray-500/25";

  const getStatusLabel = (s: PaymentStatus) =>
    s === "CAPTURED"
      ? "Successful"
      : s === "PENDING"
      ? "Pending"
      : s === "AUTHORIZED"
      ? "Authorized"
      : s === "FAILED"
      ? "Failed"
      : s === "REFUNDED"
      ? "Refunded"
      : s;

  const getPaymentMethod = (p: Payment) => {
    const id = p.providerOrderId?.toLowerCase() || "";
    if (id.includes("upi")) return "upi";
    if (id.includes("card")) return "card";
    if (id.includes("bank")) return "bank_transfer";
    return "card";
  };

  const methodIcon = (m: string) =>
    m === "card"
      ? "ri-bank-card-line"
      : m === "upi"
      ? "ri-smartphone-line"
      : m === "bank_transfer"
      ? "ri-bank-line"
      : "ri-wallet-line";

  const methodLabel = (m: string) =>
    m === "card"
      ? "Credit/Debit Card"
      : m === "upi"
      ? "UPI"
      : m === "bank_transfer"
      ? "Bank Transfer"
      : m;

  const formatAmount = (n: number) => `₹${n.toLocaleString()}`;
  const formatDateTime = (d: string) =>
    new Date(d).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const memberName = (p: Payment) =>
    p.gymSubscription?.memberProfile?.user?.name ||
    p.user?.name ||
    "Unknown Member";
  const memberEmail = (p: Payment) =>
    p.gymSubscription?.memberProfile?.user?.email ||
    p.user?.email ||
    "No email";
  const planName = (p: Payment) =>
    p.gymSubscription?.plan?.name || "Unknown Plan";

  const openRefundDialog = (payment: Payment) => {
    setRefundDialog({
      isOpen: true,
      paymentId: payment.id,
      amount: payment.amount,
      memberName: memberName(payment),
    });
  };

  const closeRefundDialog = () => {
    setRefundDialog({
      isOpen: false,
      paymentId: "",
      amount: 0,
      memberName: "",
    });
  };

  const handleRefund = async () => {
    try {
      await processRefundMutation.mutateAsync({
        paymentId: refundDialog.paymentId,
        refundAmount: refundDialog.amount,
        reason: "Admin refund",
      });
      closeRefundDialog();
      // Force an immediate refetch to ensure we have the latest data
      forceRefetch();
      // Show success toast
      success(
        "Refund Processed",
        `Successfully refunded ${formatAmount(refundDialog.amount)} to ${refundDialog.memberName}`
      );
    } catch (err) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Refund failed:', err);
      // Show error toast
      error(
        "Refund Failed",
        "There was an error processing the refund. Please try again."
      );
      // Error handling is done in the mutation, dialog will stay open to show error state
    }
  };

  const clearFilters = () => {
    setSearchTerm("");
    setFilterStatus("all");
    setFilterMethod("all");
    setCurrentPage(1);
  };

  const hasFilters =
    searchTerm || filterStatus !== "all" || filterMethod !== "all";

  /* ================= UI ================= */
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-2xl bg-gray-900/60 p-5 md:p-6 xl:p-7 ring-1 ring-inset ring-white/5 backdrop-blur-xl"
    >
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <i className="ri-wallet-3-line" />
          </div>
          <div>
            <h3 className="text-xl font-extrabold leading-tight text-white">
              Recent Payments
            </h3>
            <div className="flex items-center gap-2">
              <p className="text-xs text-gray-400">
                {paymentsLoading
                  ? "Loading…"
                  : `${payments.length}${
                      pagination ? ` of ${pagination.total}` : ""
                    } transactions`}
              </p>
              {paymentsData && !paymentsLoading && (
                <div className="flex items-center gap-1 text-xs text-green-400">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                  Live
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Toolbar — turns into a clean grid on narrow screens */}
        <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 lg:w-auto lg:auto-cols-max lg:grid-flow-col">
          <div className="relative">
            <input
              aria-label="Search payments"
              placeholder="Search payments…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg bg-black/20 py-2 pl-10 pr-3 text-sm text-gray-200 ring-1 ring-inset ring-white/10 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500/30 sm:min-w-[15rem]"
            />
            <i className="ri-search-line pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          </div>
          <div className="flex gap-2">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 pr-8 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm"
            >
              <option value="all">All Status</option>
              <option value="CAPTURED">Successful</option>
              <option value="PENDING">Pending</option>
              <option value="AUTHORIZED">Authorized</option>
              <option value="FAILED">Failed</option>
              <option value="REFUNDED">Refunded</option>
            </select>
            <select
              value={filterMethod}
              onChange={(e) => setFilterMethod(e.target.value)}
              className="px-4 py-2 pr-8 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm"
            >
              <option value="all">All Methods</option>
              <option value="card">Card</option>
              <option value="upi">UPI</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="cash">Cash</option>
            </select>
            <button
              onClick={refetchNow}
              disabled={paymentsLoading}
              className="px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-gray-300 hover:text-white hover:bg-gray-700/50 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Refresh payment data"
            >
              <i className={`ri-refresh-line ${paymentsLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Active filters */}
      {hasFilters && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {searchTerm && (
            <Chip className="bg-gray-800/60 text-gray-300">“{searchTerm}”</Chip>
          )}
          {filterStatus !== "all" && (
            <Chip className="bg-gray-800/60 text-gray-300">
              Status: {filterStatus}
            </Chip>
          )}
          {filterMethod !== "all" && (
            <Chip className="bg-gray-800/60 text-gray-300">
              Method: {filterMethod}
            </Chip>
          )}
          <button
            onClick={clearFilters}
            className="ml-1 text-xs font-medium text-red-400 hover:text-red-300"
          >
            Clear
          </button>
        </div>
      )}

      {/* Stats — auto-fit tiles avoid overflow at any width */}
      <div className="mb-7 grid grid-cols-[repeat(auto-fit,minmax(12rem,1fr))] gap-4">
        {analyticsLoading ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : analyticsError ? (
          <div className="col-span-full">
            <ErrorDisplay
              error={analyticsError}
              onRetry={() => window.location.reload()}
            />
          </div>
        ) : (
          <>
            <StatTile
              icon="ri-money-dollar-circle-line"
              accent="green"
              label="Total Revenue"
              value={formatAmount(analytics?.totalRevenue || 0)}
            />
            <StatTile
              icon="ri-check-line"
              accent="blue"
              label="Successful"
              value={
                analytics?.transactionsByStatus?.find(
                  (t) => t.status === "CAPTURED"
                )?.count || 0
              }
            />
            <StatTile
              icon="ri-time-line"
              accent="yellow"
              label="Pending"
              value={
                analytics?.transactionsByStatus?.find(
                  (t) => t.status === "PENDING"
                )?.count || 0
              }
            />
            <StatTile
              icon="ri-close-line"
              accent="red"
              label="Failed"
              value={
                analytics?.transactionsByStatus?.find(
                  (t) => t.status === "FAILED"
                )?.count || 0
              }
            />
          </>
        )}
      </div>

      {/* Payments list */}
      <div className="space-y-4">
        {paymentsLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <PaymentRowSkeleton key={i} />
          ))
        ) : paymentsError ? (
          <ErrorDisplay
            title="Failed to Load Payments"
            error={paymentsError}
            onRetry={refetchPayments}
            showReload
          />
        ) : payments.length === 0 ? (
          <PaymentsEmptyState
            hasFilters={!!hasFilters}
            searchTerm={searchTerm}
            filterStatus={filterStatus}
            filterMethod={filterMethod}
            onClearFilters={clearFilters}
          />
        ) : (
          payments.map((p: Payment, i: number) => {
            const method = getPaymentMethod(p);
            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.035 }}
                className="group overflow-hidden rounded-2xl bg-gray-900/50 p-5 ring-1 ring-inset ring-white/5 transition hover:bg-gray-900/70 hover:ring-white/10"
              >
                {/* Top bar */}
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <Chip className={`${getStatusColor(p.status)} ring-1`}>
                    {getStatusLabel(p.status)}
                  </Chip>
                  <Chip className="bg-gray-800/60 text-gray-300">
                    <i className={`${methodIcon(method)} mr-1.5`} />
                    {methodLabel(method)}
                  </Chip>
                  <span className="ml-auto truncate text-xs text-gray-500">
                    {p.providerOrderId}
                  </span>
                </div>

                {/* Content grid: 1 → 2 → 4 tracks + actions auto slot */}
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
                  {/* Member */}
                  <div className="min-w-0">
                    <div className="text-xs text-gray-400">Member</div>
                    <div className="truncate font-medium text-white">
                      {memberName(p)}
                    </div>
                    <div className="truncate text-xs text-gray-500">
                      {memberEmail(p)}
                    </div>
                  </div>

                  {/* Plan */}
                  <div className="min-w-0">
                    <div className="text-xs text-gray-400">Plan</div>
                    <div className="truncate font-medium text-white">
                      {planName(p)}
                    </div>
                    <div className="text-xs text-gray-500">
                      Subscription Payment
                    </div>
                  </div>

                  {/* Date */}
                  <div>
                    <div className="text-xs text-gray-400">Date &amp; Time</div>
                    <div className="font-medium text-white">
                      {formatDateTime(p.createdAt)}
                    </div>
                  </div>

                  {/* Amount */}
                  <div>
                    <div className="text-xs text-gray-400">Amount</div>
                    <div
                      className={`text-lg font-extrabold ${
                        p.status === "CAPTURED"
                          ? "text-green-400"
                          : p.status === "REFUNDED"
                          ? "text-purple-300"
                          : p.status === "FAILED"
                          ? "text-red-400"
                          : "text-yellow-300"
                      }`}
                    >
                      {formatAmount(p.amount)}
                    </div>
                  </div>
                </div>

                {/* Actions row sits on its own so it never crowds the grid */}
                <div className="mt-4 flex flex-wrap gap-2">
                  <button className="rounded-lg bg-black/20 px-3 py-1.5 text-xs text-gray-300 ring-1 ring-inset ring-white/10 transition hover:bg-black/30">
                    <i className="ri-eye-line mr-1" />
                    Details
                  </button>
                  {p.status === "CAPTURED" && (
                    <button
                      onClick={() => openRefundDialog(p)}
                      disabled={processRefundMutation.isLoading}
                      className="rounded-lg bg-purple-500/15 px-3 py-1.5 text-xs font-medium text-purple-300 ring-1 ring-inset ring-purple-500/25 transition hover:bg-purple-500/25 disabled:opacity-50"
                    >
                      <i className="ri-refund-line mr-1" />
                      {processRefundMutation.isLoading && refundDialog.paymentId === p.id
                        ? "Processing…"
                        : "Refund"}
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="mt-7 flex flex-col items-center justify-between gap-3 sm:flex-row">
          <div className="text-sm text-gray-400">
            Showing {(pagination.page - 1) * pagination.limit + 1} to{" "}
            {Math.min(pagination.page * pagination.limit, pagination.total)} of{" "}
            {pagination.total} payments
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={!pagination.hasPrev || paymentsLoading}
              className="rounded-lg bg-black/20 px-3 py-1.5 text-sm text-gray-300 ring-1 ring-inset ring-white/10 transition hover:bg-black/30 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <i className="ri-arrow-left-line mr-1" />
              Previous
            </button>
            <span className="rounded-lg bg-gray-900/50 px-3 py-1.5 text-sm text-gray-300 ring-1 ring-inset ring-white/5">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => p + 1)}
              disabled={!pagination.hasNext || paymentsLoading}
              className="rounded-lg bg-black/20 px-3 py-1.5 text-sm text-gray-300 ring-1 ring-inset ring-white/10 transition hover:bg-black/30 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next <i className="ri-arrow-right-line ml-1" />
            </button>
          </div>
        </div>
      )}

      {/* Refund Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={refundDialog.isOpen}
        onClose={closeRefundDialog}
        onConfirm={handleRefund}
        title="Confirm Refund"
        message={`Are you sure you want to refund ${formatAmount(refundDialog.amount)} to ${refundDialog.memberName}? This action cannot be undone.`}
        confirmText="Process Refund"
        cancelText="Cancel"
        confirmVariant="danger"
        isLoading={processRefundMutation.isLoading}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onClose={removeToast} />
    </motion.div>
  );
}
