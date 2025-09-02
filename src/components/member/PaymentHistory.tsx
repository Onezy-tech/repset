'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';

interface PaymentHistoryProps {
  isLoading?: boolean;
}

export default function PaymentHistory({ isLoading = false }: PaymentHistoryProps) {
  const [filterStatus, setFilterStatus] = useState('All Payments');

  const payments = [
    {
      id: 'pi_1234567890',
      date: 'Feb 1, 2024',
      description: 'Premium Monthly',
      detail: 'Monthly subscription payment',
      amount: '$99.99 USD',
      status: 'CAPTURED',
      method: 'via Stripe'
    },
    {
      id: 'pi_0987654321',
      date: 'Jan 1, 2024',
      description: 'Premium Monthly',
      detail: 'Monthly subscription payment',
      amount: '$99.99 USD',
      status: 'CAPTURED',
      method: 'via Stripe'
    },
    {
      id: 'pi_1357924680',
      date: 'Feb 5, 2024',
      description: 'Day Pass',
      detail: 'Single day access pass',
      amount: '$15.00 USD',
      status: 'PENDING',
      method: 'via Stripe'
    },
    {
      id: 'pi_2468135790',
      date: 'Jan 28, 2024',
      description: 'Annual Premium',
      detail: 'Annual subscription payment - failed',
      amount: '$299.99 USD',
      status: 'FAILED',
      method: 'via Stripe'
    }
  ];

  const summary = {
    totalPaid: '$199.98',
    pending: '$15.00',
    totalTransactions: 4
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'CAPTURED':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'PENDING':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'FAILED':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'CAPTURED':
        return 'ri-check-circle-fill';
      case 'PENDING':
        return 'ri-time-line';
      case 'FAILED':
        return 'ri-close-circle-fill';
      default:
        return 'ri-question-line';
    }
  };

  const handleAction = (paymentId: string, action: 'download' | 'view' | 'retry') => {
    console.log(`${action} payment:`, paymentId);
  };

  const handleExport = () => {
    console.log('Exporting payment history...');
  };

  const handleMakePayment = () => {
    console.log('Opening payment modal...');
  };

  const handlePaymentMethods = () => {
    console.log('Opening payment methods...');
  };

  const handleDownloadReceipts = () => {
    console.log('Downloading all receipts...');
  };

  if (isLoading) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
        <div className="h-6 bg-gray-700 rounded w-48 animate-pulse mb-6"></div>
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-20 bg-gray-800/50 rounded-lg animate-pulse"></div>
          ))}
        </div>
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-16 bg-gray-800/50 rounded-lg animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <i className="ri-credit-card-line text-red-400 text-2xl"></i>
          <div>
            <h2 className="text-xl font-bold text-white">Payment History</h2>
          </div>
        </div>
        
        <div className="flex space-x-2">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-1 bg-gray-700 text-gray-300 border border-gray-600 rounded text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
          >
            <option>All Payments</option>
            <option>Captured</option>
            <option>Pending</option>
            <option>Failed</option>
          </select>
          <button
            onClick={handleExport}
            className="px-3 py-1 bg-red-600 text-white rounded text-sm font-medium hover:bg-red-700 transition-colors"
          >
            <i className="ri-download-line mr-1"></i>
            Export
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-green-900/20 border border-green-800/30 rounded-lg p-4"
        >
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-money-dollar-circle-line text-green-400"></i>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-400">{summary.totalPaid}</div>
              <div className="text-green-300 text-sm">Total Paid</div>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="bg-yellow-900/20 border border-yellow-800/30 rounded-lg p-4"
        >
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-yellow-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-time-line text-yellow-400"></i>
            </div>
            <div>
              <div className="text-2xl font-bold text-yellow-400">{summary.pending}</div>
              <div className="text-yellow-300 text-sm">Pending</div>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-blue-900/20 border border-blue-800/30 rounded-lg p-4"
        >
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-file-list-line text-blue-400"></i>
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-400">{summary.totalTransactions}</div>
              <div className="text-blue-300 text-sm">Total Transactions</div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Payment Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-800">
              <th className="text-left text-gray-400 font-medium text-sm py-3">DATE</th>
              <th className="text-left text-gray-400 font-medium text-sm py-3">DESCRIPTION</th>
              <th className="text-left text-gray-400 font-medium text-sm py-3">AMOUNT</th>
              <th className="text-left text-gray-400 font-medium text-sm py-3">STATUS</th>
              <th className="text-left text-gray-400 font-medium text-sm py-3">ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((payment, index) => (
              <motion.tr
                key={payment.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors"
              >
                <td className="py-4">
                  <div>
                    <div className="text-white font-medium">{payment.date}</div>
                    <div className="text-gray-400 text-xs">{payment.id}</div>
                  </div>
                </td>
                <td className="py-4">
                  <div>
                    <div className="text-white font-medium">{payment.description}</div>
                    <div className="text-gray-400 text-sm">{payment.detail}</div>
                  </div>
                </td>
                <td className="py-4">
                  <div>
                    <div className="text-white font-medium">{payment.amount}</div>
                    <div className="text-gray-400 text-sm">{payment.method}</div>
                  </div>
                </td>
                <td className="py-4">
                  <span className={`inline-flex items-center px-3 py-1 rounded-lg text-xs font-medium border ${getStatusColor(payment.status)}`}>
                    <i className={`${getStatusIcon(payment.status)} mr-1.5`}></i>
                    {payment.status}
                  </span>
                </td>
                <td className="py-4">
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleAction(payment.id, 'download')}
                      className="w-8 h-8 bg-gray-700 hover:bg-gray-600 rounded flex items-center justify-center transition-colors"
                      title="Download Receipt"
                    >
                      <i className="ri-download-line text-gray-300 text-sm"></i>
                    </button>
                    <button
                      onClick={() => handleAction(payment.id, 'view')}
                      className="w-8 h-8 bg-gray-700 hover:bg-gray-600 rounded flex items-center justify-center transition-colors"
                      title="View Details"
                    >
                      <i className="ri-eye-line text-gray-300 text-sm"></i>
                    </button>
                    {payment.status === 'FAILED' && (
                      <button
                        onClick={() => handleAction(payment.id, 'retry')}
                        className="w-8 h-8 bg-red-600 hover:bg-red-700 rounded flex items-center justify-center transition-colors"
                        title="Retry Payment"
                      >
                        <i className="ri-refresh-line text-white text-sm"></i>
                      </button>
                    )}
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-center space-x-4 mt-6 pt-4 border-t border-gray-800">
        <button
          onClick={handleMakePayment}
          className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors"
        >
          <i className="ri-add-line mr-2"></i>
          Make Payment
        </button>
        <button
          onClick={handlePaymentMethods}
          className="px-4 py-2 bg-gray-700 text-gray-300 rounded-lg font-medium hover:bg-gray-600 transition-colors"
        >
          <i className="ri-settings-line mr-2"></i>
          Payment Methods
        </button>
        <button
          onClick={handleDownloadReceipts}
          className="px-4 py-2 bg-gray-700 text-gray-300 rounded-lg font-medium hover:bg-gray-600 transition-colors"
        >
          <i className="ri-file-download-line mr-2"></i>
          Download All Receipts
        </button>
      </div>
    </div>
  );
}
