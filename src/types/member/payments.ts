export interface PaymentTransaction {
  id: string;
  amount: number;
  currency: string;
  status: 'CAPTURED' | 'PENDING' | 'AUTHORIZED' | 'FAILED' | 'REFUNDED';
  provider: string;
  providerId: string;
  date: string;
  planName: string;
  receiptUrl: string;
  description: string;
}

export interface PaymentSummary {
  totalPaid: number;
  pending: number;
  totalTransactions: number;
  currency: string;
}

export interface PaymentsSectionProps {
  gymId?: string;
  payments?: PaymentTransaction[];
  summary?: PaymentSummary;
  isLoading?: boolean;
  className?: string;
}

export type PaymentStatusFilter = 'ALL' | 'CAPTURED' | 'PENDING' | 'FAILED' | 'REFUNDED';
