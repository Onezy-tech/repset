/**
 * Types for Simple Payment Tracking System
 */

export enum PaymentMethod {
    CASH = 'CASH',
    BANK_TRANSFER = 'BANK_TRANSFER',
    CHEQUE = 'CHEQUE',
    UPI = 'UPI',
    OTHER = 'OTHER'
}

export interface StaffPaymentRecord {
    id: string;
    staffId: string;
    gymId: string;
    amount: number;
    paymentDate: Date;
    description: string;
    paymentMethod: PaymentMethod;
    notes?: string;
    isManual: boolean;
    recordedBy: string;
    createdAt: Date;
    updatedAt: Date;
    staff?: {
        user: {
            name: string;
            email: string;
        };
    };
}

export interface PaymentSummary {
    totalPayments: number;
    totalAmount: number;
    averagePayment: number;
    paymentsByMethod: Record<string, number>;
    period: {
        startDate: Date;
        endDate: Date;
    };
}
