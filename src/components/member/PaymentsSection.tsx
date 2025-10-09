'use client';

import { PaymentStatus } from '@prisma/client';
import { format } from 'date-fns';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { api } from '../../trpc';

export default function PaymentsSection() {
  const [selectedStatus, setSelectedStatus] = useState<PaymentStatus | 'ALL'>('ALL');
  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = 10;

  // Fetch payment history
  const {
    data: paymentHistoryData,
    isLoading,
    refetch,
  } = api.platform.paymentHistory.getPaymentHistory.useQuery({
    status: selectedStatus === 'ALL' ? [] : [selectedStatus as PaymentStatus],
    limit: pageSize,
    offset: currentPage * pageSize,
  });

  const payments = paymentHistoryData?.data.payments || [];
  const summary = paymentHistoryData?.data.summary;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'CAPTURED':
        return 'text-green-400 bg-green-400/10 border-green-400/20';
      case 'PENDING':
        return 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20';
      case 'AUTHORIZED':
        return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
      case 'FAILED':
        return 'text-red-400 bg-red-400/10 border-red-400/20';
      case 'REFUNDED':
        return 'text-purple-400 bg-purple-400/10 border-purple-400/20';
      default:
        return 'text-gray-400 bg-gray-400/10 border-gray-400/20';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'CAPTURED':
        return 'ri-check-line';
      case 'PENDING':
        return 'ri-time-line';
      case 'AUTHORIZED':
        return 'ri-shield-check-line';
      case 'FAILED':
        return 'ri-close-line';
      case 'REFUNDED':
        return 'ri-refund-line';
      default:
        return 'ri-question-line';
    }
  };

  const statusOptions: Array<PaymentStatus | 'ALL'> = ['ALL', 'CAPTURED', 'PENDING', 'FAILED', 'REFUNDED'];

  const handleDownloadReceipt = async (paymentId: string) => {
    try {
      const response = await fetch(`/api/receipts/pdf/${paymentId}`);
      const data = await response.json();

      if (data.success && data.pdfUrl) {
        window.open(data.pdfUrl, '_blank');
      }
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to download receipt:', error);
    }
  };

  const handleDownloadInvoice = async (invoiceId: string) => {
    try {
      const response = await fetch(`/api/invoices/pdf/${invoiceId}`);
      const data = await response.json();

      if (data.success && data.pdfUrl) {
        window.open(data.pdfUrl, '_blank');
      }
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to download invoice:', error);
    }
  };

  const totalPages = paymentHistoryData?.data.pagination.total
    ? Math.ceil(paymentHistoryData.data.pagination.total / pageSize)
    : 0;

  if (isLoading) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin w-8 h-8 border-2 border-gray-600 border-t-red-400 rounded-full"></div>
          <span className="ml-3 text-gray-400">Loading payment history...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white">Payment History</h2>
        <div className="flex items-center space-x-3">
          <select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value as PaymentStatus | 'ALL');
              setCurrentPage(0);
            }}
            className="bg-gray-800 text-white text-sm rounded-lg px-3 py-2 border border-gray-700 focus:border-red-600 focus:outline-none pr-8"
          >
            {statusOptions.map(status => (
              <option key={status} value={status}>
                {status === 'ALL' ? 'All Payments' : status}
              </option>
            ))}
          </select>
          <button
            onClick={() => refetch()}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg transition-colors"
          >
            <i className="ri-refresh-line mr-2"></i>
            Refresh
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-gradient-to-br from-green-600/10 to-green-800/10 border border-green-600/20 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-white">₹{summary.totalPaid.toFixed(2)}</div>
                <div className="text-green-400 text-sm font-medium">Total Paid</div>
              </div>
              <i className="ri-money-dollar-circle-line text-green-400 text-2xl"></i>
            </div>
          </div>

          <div className="bg-gradient-to-br from-yellow-600/10 to-yellow-800/10 border border-yellow-600/20 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-white">₹{summary.totalPending.toFixed(2)}</div>
                <div className="text-yellow-400 text-sm font-medium">Pending</div>
              </div>
              <i className="ri-time-line text-yellow-400 text-2xl"></i>
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-600/10 to-blue-800/10 border border-blue-600/20 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-white">{summary.totalTransactions}</div>
                <div className="text-blue-400 text-sm font-medium">Total Transactions</div>
              </div>
              <i className="ri-file-list-line text-blue-400 text-2xl"></i>
            </div>
          </div>
        </div>
      )}

      {/* Payments Table */}
      <div className="bg-gray-800/30 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-700/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Description
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {payments.map((payment: any, index: number) => (
                <motion.tr
                  key={payment.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="hover:bg-gray-700/30 transition-colors"
                >
                  <td className="px-4 py-4 whitespace-nowrap">
                    <div className="text-sm text-white">
                      {format(new Date(payment.createdAt), 'MMM dd, yyyy')}
                    </div>
                    <div className="text-xs text-gray-400">
                      {payment.providerPaymentId || payment.providerOrderId}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="text-sm font-medium text-white">
                      {payment.planName || 'Subscription Payment'}
                    </div>
                    {payment.gymName && (
                      <div className="text-xs text-gray-400">{payment.gymName}</div>
                    )}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <div className="text-sm font-bold text-white">
                      ₹{payment.amount.toFixed(2)}
                    </div>
                    <div className="text-xs text-gray-400">{payment.paymentType}</div>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <div className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(payment.status)}`}>
                      <i className={`${getStatusIcon(payment.status)} text-xs`}></i>
                      <span>{payment.status}</span>
                    </div>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleDownloadReceipt(payment.id)}
                        className="text-blue-400 hover:text-blue-300 transition-colors"
                        title="Download Receipt"
                      >
                        <i className="ri-download-line"></i>
                      </button>
                      {payment.invoice && (
                        <button
                          onClick={() => handleDownloadInvoice(payment.invoice.id)}
                          className="text-green-400 hover:text-green-300 transition-colors"
                          title="Download Invoice"
                        >
                          <i className="ri-file-text-line"></i>
                        </button>
                      )}
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>

        {payments.length === 0 && (
          <div className="text-center py-12">
            <i className="ri-file-list-line text-gray-600 text-4xl mb-4"></i>
            <h3 className="text-lg font-semibold text-gray-400 mb-2">No payments found</h3>
            <p className="text-gray-500">No payments match the selected filter</p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6">
          <div className="text-sm text-gray-400">
            Showing {currentPage * pageSize + 1} to{' '}
            {Math.min((currentPage + 1) * pageSize, paymentHistoryData?.data.pagination.total || 0)} of{' '}
            {paymentHistoryData?.data.pagination.total || 0} results
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
              disabled={currentPage === 0}
              className="px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <i className="ri-arrow-left-line"></i>
            </button>

            <span className="text-sm text-gray-400">
              Page {currentPage + 1} of {totalPages}
            </span>

            <button
              onClick={() => setCurrentPage(Math.min(totalPages - 1, currentPage + 1))}
              disabled={currentPage >= totalPages - 1}
              className="px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <i className="ri-arrow-right-line"></i>
            </button>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-3 mt-6 pt-6 border-t border-gray-800">
        <button className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg transition-colors">
          <i className="ri-add-line mr-2"></i>
          Make Payment
        </button>
        <button className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 text-sm rounded-lg transition-colors">
          <i className="ri-settings-line mr-2"></i>
          Payment Methods
        </button>
      </div>
    </div>
  );
}