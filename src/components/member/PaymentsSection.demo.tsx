"use client";

import React from 'react';
import { PaymentsSection } from './PaymentsSection';
import { PaymentTransaction, PaymentSummary } from '@/types/member/payments';

// Mock data for demo
const mockPayments: PaymentTransaction[] = [
  {
    id: '1',
    amount: 2500,
    currency: 'INR',
    status: 'CAPTURED',
    provider: 'Razorpay',
    providerId: 'pay_123',
    date: '2024-01-15',
    planName: 'Premium Monthly',
    receiptUrl: 'https://example.com/receipt1',
    description: 'Monthly gym membership',
  },
  {
    id: '2',
    amount: 1500,
    currency: 'INR',
    status: 'PENDING',
    provider: 'Stripe',
    providerId: 'pi_456',
    date: '2024-01-10',
    planName: 'Basic Monthly',
    receiptUrl: 'https://example.com/receipt2',
    description: 'Monthly gym membership',
  },
  {
    id: '3',
    amount: 3000,
    currency: 'INR',
    status: 'FAILED',
    provider: 'Razorpay',
    providerId: 'pay_789',
    date: '2024-01-05',
    planName: 'Premium Quarterly',
    receiptUrl: '',
    description: 'Quarterly gym membership',
  },
  {
    id: '4',
    amount: 2000,
    currency: 'INR',
    status: 'REFUNDED',
    provider: 'Stripe',
    providerId: 'pi_101',
    date: '2024-01-01',
    planName: 'Basic Monthly',
    receiptUrl: 'https://example.com/receipt4',
    description: 'Monthly gym membership - Refunded',
  },
];

const mockSummary: PaymentSummary = {
  totalPaid: 4500,
  pending: 1500,
  totalTransactions: 4,
  currency: 'INR',
};

export const PaymentsSectionDemo: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-950 p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-8">PaymentsSection Demo</h1>
        
        <div className="space-y-12">
          {/* With Data */}
          <div>
            <h2 className="text-xl font-semibold text-white mb-4">With Payment Data</h2>
            <PaymentsSection payments={mockPayments} summary={mockSummary} />
          </div>
          
          {/* Empty State */}
          <div>
            <h2 className="text-xl font-semibold text-white mb-4">Empty State</h2>
            <PaymentsSection payments={[]} />
          </div>
          
          {/* Loading State */}
          <div>
            <h2 className="text-xl font-semibold text-white mb-4">Loading State</h2>
            <PaymentsSection isLoading={true} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentsSectionDemo;