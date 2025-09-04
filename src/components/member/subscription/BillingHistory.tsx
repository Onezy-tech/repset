'use client';

import { useState } from 'react';

export default function BillingHistory() {
  const [filter, setFilter] = useState('all');
  
  const billingHistory = [
    {
      id: 1,
      date: '2024-01-15',
      amount: 49.99,
      status: 'paid',
      description: 'Premium Plus Monthly',
      invoice: 'INV-2024-001',
      method: 'Visa ****1234'
    },
    {
      id: 2,
      date: '2023-12-15',
      amount: 49.99,
      status: 'paid',
      description: 'Premium Plus Monthly',
      invoice: 'INV-2023-012',
      method: 'Visa ****1234'
    },
    {
      id: 3,
      date: '2023-11-15',
      amount: 49.99,
      status: 'paid',
      description: 'Premium Plus Monthly',
      invoice: 'INV-2023-011',
      method: 'Visa ****1234'
    },
    {
      id: 4,
      date: '2023-10-15',
      amount: 49.99,
      status: 'failed',
      description: 'Premium Plus Monthly',
      invoice: 'INV-2023-010',
      method: 'Visa ****1234'
    },
    {
      id: 5,
      date: '2023-09-15',
      amount: 49.99,
      status: 'paid',
      description: 'Premium Plus Monthly',
      invoice: 'INV-2023-009',
      method: 'Visa ****1234'
    },
    {
      id: 6,
      date: '2023-08-15',
      amount: 49.99,
      status: 'paid',
      description: 'Premium Plus Monthly',
      invoice: 'INV-2023-008',
      method: 'Visa ****1234'
    }
  ];

  const filteredHistory = billingHistory.filter(item => 
    filter === 'all' || item.status === filter
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'text-green-500 bg-green-500/10';
      case 'failed': return 'text-red-500 bg-red-500/10';
      case 'pending': return 'text-yellow-500 bg-yellow-500/10';
      default: return 'text-gray-500 bg-gray-500/10';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid': return 'ri-check-line';
      case 'failed': return 'ri-close-line';
      case 'pending': return 'ri-time-line';
      default: return 'ri-question-line';
    }
  };

  return (
    <div className="bg-gray-800/50 backdrop-blur-xl rounded-2xl p-6 border border-gray-700/50">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-white mb-1">Billing History</h2>
          <p className="text-gray-400">View your payment history and download invoices</p>
        </div>
        
        <div className="flex items-center gap-3">
          <select 
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm pr-8"
          >
            <option value="all">All Payments</option>
            <option value="paid">Successful</option>
            <option value="failed">Failed</option>
            <option value="pending">Pending</option>
          </select>
          
          <button className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white text-sm transition-colors whitespace-nowrap">
            <i className="ri-download-line"></i>
            Export
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {filteredHistory.map((item) => (
          <div key={item.id} className="bg-gray-700/30 rounded-xl p-4 hover:bg-gray-700/50 transition-colors">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${getStatusColor(item.status)}`}>
                  <i className={`${getStatusIcon(item.status)} text-lg`}></i>
                </div>
                
                <div>
                  <p className="font-medium text-white">{item.description}</p>
                  <div className="flex items-center gap-4 text-sm text-gray-400">
                    <span>{new Date(item.date).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>{item.method}</span>
                    <span>•</span>
                    <span>{item.invoice}</span>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="font-semibold text-white">${item.amount}</p>
                  <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(item.status)}`}>
                    <i className={`${getStatusIcon(item.status)} text-xs`}></i>
                    {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                  </span>
                </div>
                
                <div className="flex items-center gap-2">
                  <button className="w-8 h-8 bg-gray-600 hover:bg-gray-500 rounded-lg flex items-center justify-center text-gray-300 hover:text-white transition-colors">
                    <i className="ri-download-line text-sm"></i>
                  </button>
                  <button className="w-8 h-8 bg-gray-600 hover:bg-gray-500 rounded-lg flex items-center justify-center text-gray-300 hover:text-white transition-colors">
                    <i className="ri-eye-line text-sm"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between text-sm text-gray-400">
        <p>Showing {filteredHistory.length} of {billingHistory.length} transactions</p>
        <div className="flex items-center gap-2">
          <button className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded text-white transition-colors">
            Previous
          </button>
          <button className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded text-white transition-colors">
            Next
          </button>
        </div>
      </div>
    </div>
  );
}