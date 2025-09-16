'use client';

import { api } from '@/trpc';
import { PaymentMethod } from '@/types/payment-tracking';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { toast } from 'sonner';

interface PaymentTrackingViewProps {
    staffId: string;
    gymId: string;
}

interface PaymentFormData {
    amount: string;
    paymentDate: string;
    description: string;
    paymentMethod: PaymentMethod;
    notes: string;
}

export default function PaymentTrackingView({
    staffId,
    gymId
}: PaymentTrackingViewProps) {
    const [showAddPayment, setShowAddPayment] = useState(false);
    const [formData, setFormData] = useState<PaymentFormData>({
        amount: '',
        paymentDate: new Date().toISOString().split('T')[0] ?? '',
        description: '',
        paymentMethod: PaymentMethod.CASH,
        notes: ''
    });
    const [dateRange, setDateRange] = useState({
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        endDate: new Date()
    });

    // Get payment records
    const {
        data: recordsResponse,
        isLoading: recordsLoading,
        refetch: refetchRecords
    } = api.gym.paymentTracking.getPaymentRecords.useQuery(
        {
            staffId,
            gymId,
            startDate: dateRange.startDate,
            endDate: dateRange.endDate
        },
        { enabled: !!staffId && !!gymId }
    );

    // Get payment summary
    const {
        data: summaryResponse,
        isLoading: summaryLoading,
        refetch: refetchSummary
    } = api.gym.paymentTracking.getPaymentSummary.useQuery(
        {
            staffId,
            gymId,
            startDate: dateRange.startDate,
            endDate: dateRange.endDate
        },
        { enabled: !!staffId && !!gymId }
    );

    // Add payment mutation
    const addPaymentMutation = api.gym.paymentTracking.addPayment.useMutation({
        onSuccess: () => {
            toast.success('Payment record added successfully');
            setShowAddPayment(false);
            setFormData({
                amount: '',
                paymentDate: new Date().toISOString().split('T')[0] ?? '',
                description: '',
                paymentMethod: PaymentMethod.CASH,
                notes: ''
            });
            refetchRecords();
            refetchSummary();
        },
        onError: (error) => {
            toast.error(error.message || 'Failed to add payment record');
        }
    });

    const records = recordsResponse?.data || [];
    const summary = summaryResponse?.data;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.amount || !formData.description) {
            toast.error('Please fill in all required fields');
            return;
        }

        const amount = parseFloat(formData.amount);
        if (isNaN(amount) || amount <= 0) {
            toast.error('Please enter a valid amount');
            return;
        }

        addPaymentMutation.mutate({
            staffId,
            gymId,
            amount,
            paymentDate: new Date(formData.paymentDate),
            description: formData.description,
            paymentMethod: formData.paymentMethod,
            notes: formData.notes || undefined
        });
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount);
    };

    const formatDate = (date: string | Date) => {
        const dateObj = typeof date === 'string' ? new Date(date) : date;
        return dateObj.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const getPaymentMethodLabel = (method: PaymentMethod) => {
        const labels: Record<PaymentMethod, string> = {
            [PaymentMethod.CASH]: 'Cash',
            [PaymentMethod.BANK_TRANSFER]: 'Bank Transfer',
            [PaymentMethod.CHEQUE]: 'Cheque',
            [PaymentMethod.UPI]: 'UPI',
            [PaymentMethod.OTHER]: 'Other'
        };
        return labels[method] || method;
    };

    const getPaymentMethodColor = (method: PaymentMethod) => {
        const colors: Record<PaymentMethod, string> = {
            [PaymentMethod.CASH]: 'bg-green-500/20 text-green-400',
            [PaymentMethod.BANK_TRANSFER]: 'bg-blue-500/20 text-blue-400',
            [PaymentMethod.CHEQUE]: 'bg-purple-500/20 text-purple-400',
            [PaymentMethod.UPI]: 'bg-orange-500/20 text-orange-400',
            [PaymentMethod.OTHER]: 'bg-gray-500/20 text-gray-400'
        };
        return colors[method] || 'bg-gray-500/20 text-gray-400';
    };

    return (
        <div className="space-y-6">
            {/* Header with Add Payment Button */}
            <div className="flex items-center justify-between">
                <h4 className="text-lg font-semibold text-white">Payment Tracking</h4>
                <button
                    onClick={() => setShowAddPayment(!showAddPayment)}
                    className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                >
                    <i className="ri-add-line mr-2"></i>
                    Add Payment
                </button>
            </div>

            {/* Add Payment Form */}
            {showAddPayment && (
                <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="bg-gray-800/30 rounded-xl p-6"
                >
                    <h5 className="text-white font-semibold mb-4">Add New Payment</h5>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="text-gray-400 text-sm">Amount (INR) *</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={formData.amount}
                                    onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                    placeholder="Enter amount"
                                    required
                                />
                            </div>
                            <div>
                                <label className="text-gray-400 text-sm">Payment Date *</label>
                                <input
                                    type="date"
                                    value={formData.paymentDate}
                                    onChange={(e) => setFormData(prev => ({ ...prev, paymentDate: e.target.value }))}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="text-gray-400 text-sm">Description *</label>
                                <input
                                    type="text"
                                    value={formData.description}
                                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                    placeholder="e.g., Salary - January 2024"
                                    required
                                />
                            </div>
                            <div>
                                <label className="text-gray-400 text-sm">Payment Method *</label>
                                <select
                                    value={formData.paymentMethod}
                                    onChange={(e) => setFormData(prev => ({ ...prev, paymentMethod: e.target.value as PaymentMethod }))}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                    required
                                >
                                    {Object.values(PaymentMethod).map(method => (
                                        <option key={method} value={method}>
                                            {getPaymentMethodLabel(method)}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="text-gray-400 text-sm">Notes (Optional)</label>
                            <textarea
                                value={formData.notes}
                                onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                                className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                placeholder="Additional notes..."
                                rows={3}
                            />
                        </div>

                        <div className="flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setShowAddPayment(false)}
                                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={addPaymentMutation.isPending}
                                className="px-4 py-2 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white rounded-lg transition-colors"
                            >
                                {addPaymentMutation.isPending ? (
                                    <>
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2 inline-block"></div>
                                        Adding...
                                    </>
                                ) : (
                                    'Add Payment'
                                )}
                            </button>
                        </div>
                    </form>
                </motion.div>
            )}

            {/* Date Range Filter */}
            <div className="bg-gray-800/30 rounded-xl p-6">
                <h5 className="text-white font-semibold mb-4">Filter by Date Range</h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="text-gray-400 text-sm">Start Date</label>
                        <input
                            type="date"
                            value={dateRange.startDate.toISOString().split('T')[0]}
                            onChange={(e) => setDateRange(prev => ({
                                ...prev,
                                startDate: new Date(e.target.value)
                            }))}
                            className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                        />
                    </div>
                    <div>
                        <label className="text-gray-400 text-sm">End Date</label>
                        <input
                            type="date"
                            value={dateRange.endDate.toISOString().split('T')[0]}
                            onChange={(e) => setDateRange(prev => ({
                                ...prev,
                                endDate: new Date(e.target.value)
                            }))}
                            className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                        />
                    </div>
                </div>
            </div>

            {/* Payment Summary */}
            {summary && !summaryLoading && (
                <div className="bg-gray-800/30 rounded-xl p-6">
                    <h5 className="text-white font-semibold mb-4">Payment Summary</h5>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="text-center">
                            <p className="text-2xl font-bold text-green-400">{formatCurrency(summary.totalAmount)}</p>
                            <p className="text-gray-400 text-sm">Total Amount</p>
                        </div>
                        <div className="text-center">
                            <p className="text-2xl font-bold text-blue-400">{summary.totalPayments}</p>
                            <p className="text-gray-400 text-sm">Total Payments</p>
                        </div>
                        <div className="text-center">
                            <p className="text-2xl font-bold text-purple-400">{formatCurrency(summary.averagePayment)}</p>
                            <p className="text-gray-400 text-sm">Average Payment</p>
                        </div>
                        <div className="text-center">
                            <p className="text-2xl font-bold text-orange-400">{Object.keys(summary.paymentsByMethod).length}</p>
                            <p className="text-gray-400 text-sm">Payment Methods</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Payment Records */}
            <div className="bg-gray-800/30 rounded-xl overflow-hidden">
                <div className="p-6 border-b border-gray-700">
                    <h5 className="text-white font-semibold">Payment Records</h5>
                </div>

                {recordsLoading ? (
                    <div className="flex items-center justify-center py-12">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500"></div>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-700/50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Date</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Amount</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Description</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Method</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Notes</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-700">
                                {records.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-12 text-center">
                                            <i className="ri-wallet-line text-4xl text-gray-600 mb-4"></i>
                                            <p className="text-gray-400">No payment records found</p>
                                            <p className="text-gray-500 text-sm mt-2">Add a payment record to get started</p>
                                        </td>
                                    </tr>
                                ) : (
                                    records.map((record: any) => (
                                        <tr key={record.id} className="hover:bg-gray-700/30">
                                            <td className="px-6 py-4 whitespace-nowrap text-white">
                                                {formatDate(record.paymentDate)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="text-green-400 font-semibold">
                                                    {formatCurrency(record.amount)}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-white max-w-xs truncate">
                                                {record.description}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPaymentMethodColor(record.paymentMethod)}`}>
                                                    {getPaymentMethodLabel(record.paymentMethod)}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-gray-400 max-w-xs truncate">
                                                {record.notes || '-'}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}