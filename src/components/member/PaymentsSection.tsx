'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';

export default function PaymentsSection() {
  const [selectedStatus, setSelectedStatus] = useState('ALL');

  const payments = [
    {
      id: '1',
      amount: 99.99,
      currency: 'USD',
      status: 'CAPTURED',
      provider: 'Stripe',
      providerId: 'pi_1234567890',
      date: '2024-02-01',
      planName: 'Premium Monthly',
      receiptUrl: '#',
      description: 'Monthly subscription payment'
    },
    {
      id: '2',
      amount: 99.99,
      currency: 'USD',
      status: 'CAPTURED',
      provider: 'Stripe',
      providerId: 'pi_0987654321',
      date: '2024-01-01',
      planName: 'Premium Monthly',
      receiptUrl: '#',
      description: 'Monthly subscription payment'
    },
    {
      id: '3',
      amount: 15.00,
      currency: 'USD',
      status: 'PENDING',
      provider: 'Stripe',
      providerId: 'pi_1357924680',
      date: '2024-02-05',
      planName: 'Day Pass',
      receiptUrl: '#',
      description: 'Single day access pass'
    },
    {
      id: '4',
      amount: 299.99,
      currency: 'USD',
      status: 'FAILED',
      provider: 'Stripe',
      providerId: 'pi_2468135790',
      date: '2024-01-28',
      planName: 'Annual Premium',
      receiptUrl: '#',
      description: 'Annual subscription payment - failed'
    }
  ];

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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const filteredPayments = selectedStatus === 'ALL' 
    ? payments 
    : payments.filter(payment => payment.status === selectedStatus);

  const statusOptions = ['ALL', 'CAPTURED', 'PENDING', 'FAILED', 'REFUNDED'];

  const totalPaid = payments
    .filter(p => p.status === 'CAPTURED')
    .reduce((sum, p) => sum + p.amount, 0);

  const pendingAmount = payments
    .filter(p => p.status === 'PENDING')
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white">Payment History</h2>
        <div className="flex items-center space-x-3">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-gray-800 text-white text-sm rounded-lg px-3 py-2 border border-gray-700 focus:border-red-600 focus:outline-none pr-8"
          >
            {statusOptions.map(status => (
              <option key={status} value={status}>
                {status === 'ALL' ? 'All Payments' : status}
              </option>
            ))}
          </select>
          <button className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg transition-colors">
            <i className="ri-download-line mr-2"></i>
            Export
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gradient-to-br from-green-600/10 to-green-800/10 border border-green-600/20 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-white">${totalPaid.toFixed(2)}</div>
              <div className="text-green-400 text-sm font-medium">Total Paid</div>
            </div>
            <i className="ri-money-dollar-circle-line text-green-400 text-2xl"></i>
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-600/10 to-yellow-800/10 border border-yellow-600/20 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-white">${pendingAmount.toFixed(2)}</div>
              <div className="text-yellow-400 text-sm font-medium">Pending</div>
            </div>
            <i className="ri-time-line text-yellow-400 text-2xl"></i>
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-600/10 to-blue-800/10 border border-blue-600/20 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-white">{payments.length}</div>
              <div className="text-blue-400 text-sm font-medium">Total Transactions</div>
            </div>
            <i className="ri-file-list-line text-blue-400 text-2xl"></i>
          </div>
        </div>
      </div>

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
              {filteredPayments.map((payment, index) => (
                <motion.tr
                  key={payment.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="hover:bg-gray-700/30 transition-colors"
                >
                  <td className="px-4 py-4 whitespace-nowrap">
                    <div className="text-sm text-white">{formatDate(payment.date)}</div>
                    <div className="text-xs text-gray-400">{payment.providerId}</div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="text-sm font-medium text-white">{payment.planName}</div>
                    <div className="text-xs text-gray-400">{payment.description}</div>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <div className="text-sm font-bold text-white">
                      ${payment.amount.toFixed(2)} {payment.currency}
                    </div>
                    <div className="text-xs text-gray-400">via {payment.provider}</div>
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
                        className="text-blue-400 hover:text-blue-300 transition-colors"
                        title="Download Receipt"
                      >
                        <i className="ri-download-line"></i>
                      </button>
                      <button
                        className="text-gray-400 hover:text-gray-300 transition-colors"
                        title="View Details"
                      >
                        <i className="ri-eye-line"></i>
                      </button>
                      {payment.status === 'FAILED' && (
                        <button
                          className="text-green-400 hover:text-green-300 transition-colors"
                          title="Retry Payment"
                        >
                          <i className="ri-refresh-line"></i>
                        </button>
                      )}
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredPayments.length === 0 && (
          <div className="text-center py-12">
            <i className="ri-file-list-line text-gray-600 text-4xl mb-4"></i>
            <h3 className="text-lg font-semibold text-gray-400 mb-2">No payments found</h3>
            <p className="text-gray-500">No payments match the selected filter</p>
          </div>
        )}
      </div>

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
        <button className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 text-sm rounded-lg transition-colors">
          <i className="ri-file-download-line mr-2"></i>
          Download All Receipts
        </button>
      </div>
    </div>
  );
}