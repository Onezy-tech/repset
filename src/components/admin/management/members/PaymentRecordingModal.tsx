'use client';

import { api } from '@/trpc';
import { AnimatePresence, motion } from 'framer-motion';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

interface PaymentRecordingModalProps {
    isOpen: boolean;
    memberId: string | null;
    subscriptionId?: string | null;
    onClose: () => void;
    onSuccess: () => void;
}

interface PaymentFormData {
    amount: number;
    paymentType: 'CASH' | 'BANK_TRANSFER' | 'UPI' | 'CARD' | 'CHEQUE' | 'ONLINE' | 'OTHER';
    discount?: {
        type: 'PERCENTAGE' | 'FIXED_AMOUNT';
        value: number;
        reason?: string;
    };
    notes?: string;
    receiptNumber?: string;
}

interface PaymentHistoryFilters {
    paymentType?: ('CASH' | 'BANK_TRANSFER' | 'UPI' | 'CARD' | 'CHEQUE' | 'ONLINE' | 'OTHER')[];
    status?: ('PENDING' | 'AUTHORIZED' | 'CAPTURED' | 'FAILED' | 'REFUNDED')[];
    dateRange?: {
        start: Date;
        end: Date;
    };
    search?: string;
}

type ModalMode = 'record' | 'history' | 'preview';

export default function PaymentRecordingModal({
    isOpen,
    memberId,
    subscriptionId,
    onClose,
    onSuccess
}: PaymentRecordingModalProps) {
    const [mode, setMode] = useState<ModalMode>('record');
    const [isLoading, setIsLoading] = useState(false);
    const [previewData, setPreviewData] = useState<any>(null);

    // Form state
    const [paymentForm, setPaymentForm] = useState<PaymentFormData>({
        amount: 0,
        paymentType: 'CASH',
        notes: '',
        receiptNumber: ''
    });

    // History filters
    const [historyFilters, setHistoryFilters] = useState<PaymentHistoryFilters>({
        search: ''
    });

    const params = useParams();
    const gymId = params?.gymId as string;

    // API queries
    const { data: memberData, isLoading: memberLoading } = api.gym.members.getMemberById.useQuery(
        { gymId, memberId: memberId || '' },
        { enabled: !!gymId && !!memberId }
    );

    const { data: subscriptionsData, isLoading: subscriptionsLoading } = api.gym.subscriptionManagement.getGymSubscriptions.useQuery(
        {
            gymId,
            filters: { memberProfileId: memberId || undefined },
            pagination: { page: 1, limit: 10 }
        },
        { enabled: !!gymId && !!memberId }
    );

    const { data: paymentHistoryData, isLoading: historyLoading, refetch: refetchHistory } = api.gym.paymentManagement.getPaymentHistory.useQuery(
        {
            gymId,
            filters: {
                memberProfileId: memberId || undefined,
                ...historyFilters
            },
            pagination: { page: 1, limit: 20 }
        },
        { enabled: !!gymId && !!memberId && mode === 'history' }
    );

    // API mutations
    const recordPaymentMutation = api.gym.paymentManagement.recordPayment.useMutation({
        onSuccess: () => {
            toast.success('Payment recorded successfully');
            refetchHistory();
            onSuccess();
            handleClose();
        },
        onError: (error) => {
            toast.error(error.message || 'Failed to record payment');
        }
    });

    const calculateDiscountQuery = api.gym.paymentManagement.calculateDiscount.useQuery(
        {
            amount: paymentForm.amount,
            discount: paymentForm.discount!
        },
        {
            enabled: !!paymentForm.discount && paymentForm.amount > 0,
            onSuccess: (data) => {
                setPreviewData(data.data);
            }
        }
    );

    // Reset form when modal opens/closes
    useEffect(() => {
        if (isOpen && memberId) {
            setMode('record');
            resetForm();
        }
    }, [isOpen, memberId]);

    const resetForm = () => {
        setPaymentForm({
            amount: 0,
            paymentType: 'CASH',
            notes: '',
            receiptNumber: ''
        });
        setPreviewData(null);
    };

    const handleClose = () => {
        setMode('record');
        resetForm();
        onClose();
    };

    const handleRecordPayment = async () => {
        if (!memberId || paymentForm.amount <= 0) {
            toast.error('Please enter a valid payment amount');
            return;
        }

        // Use provided subscriptionId or find active subscription
        let targetSubscriptionId = subscriptionId;
        if (!targetSubscriptionId && activeSubscription) {
            targetSubscriptionId = activeSubscription.id;
        }

        setIsLoading(true);
        try {
            await recordPaymentMutation.mutateAsync({
                gymId,
                memberProfileId: memberId,
                subscriptionId: targetSubscriptionId || undefined,
                amount: paymentForm.amount,
                paymentType: paymentForm.paymentType,
                discount: paymentForm.discount,
                notes: paymentForm.notes,
                receiptNumber: paymentForm.receiptNumber
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleDiscountChange = (field: string, value: any) => {
        setPaymentForm(prev => ({
            ...prev,
            discount: {
                ...prev.discount,
                [field]: value
            } as any
        }));
    };

    const removeDiscount = () => {
        setPaymentForm(prev => ({
            ...prev,
            discount: undefined
        }));
        setPreviewData(null);
    };

    const getPaymentTypeIcon = (type: string) => {
        switch (type) {
            case 'CASH': return 'ri-money-rupee-circle-line';
            case 'CARD': return 'ri-bank-card-line';
            case 'UPI': return 'ri-smartphone-line';
            case 'BANK_TRANSFER': return 'ri-bank-line';
            case 'CHEQUE': return 'ri-file-text-line';
            case 'ONLINE': return 'ri-global-line';
            default: return 'ri-money-dollar-circle-line';
        }
    };

    const getStatusColor = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'captured': return 'bg-green-500/20 text-green-400 border-green-500/30';
            case 'pending': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
            case 'failed': return 'bg-red-500/20 text-red-400 border-red-500/30';
            case 'refunded': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
            default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
        }
    };

    const formatDate = (dateInput: string | Date | undefined | null) => {
        if (!dateInput) return 'N/A';
        const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    };

    const formatDateTime = (dateInput: string | Date | undefined | null) => {
        if (!dateInput) return 'N/A';
        const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
        return date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const activeSubscription = subscriptionsData?.data?.subscriptions?.find(
        sub => sub.status === 'ACTIVE'
    );

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                onClick={handleClose}
            >
                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden"
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between p-6 border-b border-gray-800">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
                                <i className="ri-money-dollar-circle-line text-2xl text-green-400"></i>
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-white">
                                    Payment Management
                                </h2>
                                <p className="text-gray-400 text-sm">
                                    {memberData?.data?.name || 'Loading...'}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={handleClose}
                            className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-all duration-200"
                        >
                            <i className="ri-close-line text-xl"></i>
                        </button>
                    </div>

                    {/* Content */}
                    <div className="flex h-[calc(90vh-120px)]">
                        {/* Sidebar */}
                        <div className="w-80 border-r border-gray-800 p-6 overflow-y-auto">
                            {/* Mode Navigation */}
                            <div className="space-y-2 mb-6">
                                <button
                                    onClick={() => setMode('record')}
                                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all duration-200 ${mode === 'record'
                                        ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                                        : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                                        }`}
                                >
                                    <i className="ri-add-line"></i>
                                    <span>Record Payment</span>
                                </button>

                                <button
                                    onClick={() => setMode('history')}
                                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all duration-200 ${mode === 'history'
                                        ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                                        : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                                        }`}
                                >
                                    <i className="ri-history-line"></i>
                                    <span>Payment History</span>
                                </button>
                            </div>

                            {/* Member Info */}
                            {memberData?.data && (
                                <div className="bg-gray-800/30 rounded-xl p-4 mb-6">
                                    <h3 className="text-sm font-medium text-gray-400 mb-3">Member Details</h3>
                                    <div className="flex items-center gap-3 mb-3">
                                        <img
                                            src={memberData.data.avatar || '/gym-placeholder.svg'}
                                            alt={memberData.data.name}
                                            className="w-10 h-10 rounded-lg object-cover"
                                        />
                                        <div>
                                            <div className="text-white font-medium text-sm">{memberData.data.name}</div>
                                            <div className="text-gray-400 text-xs">{memberData.data.email}</div>
                                        </div>
                                    </div>

                                    {activeSubscription && (
                                        <div className="pt-3 border-t border-gray-700">
                                            <div className="text-xs text-gray-400 mb-1">Active Plan</div>
                                            <div className="text-white text-sm font-medium">{activeSubscription.plan.name}</div>
                                            <div className="text-gray-400 text-xs">₹{activeSubscription.plan.price.toLocaleString()}</div>
                                            <div className="text-xs text-gray-400 mt-1">
                                                Status: <span className="text-green-400">{activeSubscription.status}</span>
                                            </div>
                                            {activeSubscription.currentPeriodEnd && (
                                                <div className="text-xs text-gray-400">
                                                    Expires: {formatDate(activeSubscription.currentPeriodEnd)}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Quick Actions */}
                            {mode === 'record' && activeSubscription && (
                                <div className="bg-gray-800/30 rounded-xl p-4">
                                    <h3 className="text-sm font-medium text-gray-400 mb-3">Quick Actions</h3>
                                    <button
                                        onClick={() => setPaymentForm(prev => ({ ...prev, amount: activeSubscription.plan.price }))}
                                        className="w-full p-3 bg-gray-700/50 hover:bg-gray-700 rounded-lg text-left transition-all duration-200"
                                    >
                                        <div className="text-white text-sm font-medium">Full Plan Amount</div>
                                        <div className="text-gray-400 text-xs">₹{activeSubscription.plan.price.toLocaleString()}</div>
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Main Content */}
                        <div className="flex-1 p-6 overflow-y-auto">
                            {memberLoading ? (
                                <div className="flex items-center justify-center h-full">
                                    <div className="animate-spin w-8 h-8 border-2 border-gray-600 border-t-green-400 rounded-full"></div>
                                    <span className="ml-3 text-gray-400">Loading...</span>
                                </div>
                            ) : (
                                <div className="space-y-6">
                                    {/* Record Payment Mode */}
                                    {mode === 'record' && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="space-y-6"
                                        >
                                            <div className="bg-gray-800/30 rounded-xl p-6">
                                                <h3 className="text-lg font-bold text-white mb-6">Record New Payment</h3>

                                                <div className="grid grid-cols-2 gap-6">
                                                    {/* Amount */}
                                                    <div className="col-span-2">
                                                        <label className="block text-sm font-medium text-gray-300 mb-2">
                                                            Payment Amount *
                                                        </label>
                                                        <div className="relative">
                                                            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">₹</span>
                                                            <input
                                                                type="number"
                                                                min="0"
                                                                step="0.01"
                                                                value={paymentForm.amount || ''}
                                                                onChange={(e) => setPaymentForm(prev => ({ ...prev, amount: parseFloat(e.target.value) || 0 }))}
                                                                className="w-full pl-8 pr-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all duration-200"
                                                                placeholder="0.00"
                                                            />
                                                        </div>
                                                    </div>

                                                    {/* Payment Type */}
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-300 mb-2">
                                                            Payment Method *
                                                        </label>
                                                        <select
                                                            value={paymentForm.paymentType}
                                                            onChange={(e) => setPaymentForm(prev => ({ ...prev, paymentType: e.target.value as any }))}
                                                            className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all duration-200"
                                                        >
                                                            <option value="CASH">Cash</option>
                                                            <option value="CARD">Card</option>
                                                            <option value="UPI">UPI</option>
                                                            <option value="BANK_TRANSFER">Bank Transfer</option>
                                                            <option value="CHEQUE">Cheque</option>
                                                            <option value="ONLINE">Online</option>
                                                            <option value="OTHER">Other</option>
                                                        </select>
                                                    </div>

                                                    {/* Receipt Number */}
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-300 mb-2">
                                                            Receipt Number (Optional)
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={paymentForm.receiptNumber || ''}
                                                            onChange={(e) => setPaymentForm(prev => ({ ...prev, receiptNumber: e.target.value }))}
                                                            className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all duration-200"
                                                            placeholder="RCP-001"
                                                        />
                                                    </div>
                                                </div>

                                                {/* Discount Section */}
                                                <div className="mt-6 pt-6 border-t border-gray-700">
                                                    <div className="flex items-center justify-between mb-4">
                                                        <h4 className="text-md font-medium text-white">Apply Discount</h4>
                                                        {!paymentForm.discount ? (
                                                            <button
                                                                onClick={() => setPaymentForm(prev => ({ ...prev, discount: { type: 'PERCENTAGE', value: 0 } }))}
                                                                className="px-3 py-1 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-lg text-sm hover:bg-blue-500/30 transition-all duration-200"
                                                            >
                                                                <i className="ri-add-line mr-1"></i>
                                                                Add Discount
                                                            </button>
                                                        ) : (
                                                            <button
                                                                onClick={removeDiscount}
                                                                className="px-3 py-1 bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg text-sm hover:bg-red-500/30 transition-all duration-200"
                                                            >
                                                                <i className="ri-close-line mr-1"></i>
                                                                Remove
                                                            </button>
                                                        )}
                                                    </div>

                                                    {paymentForm.discount && (
                                                        <div className="grid grid-cols-3 gap-4">
                                                            <div>
                                                                <label className="block text-sm font-medium text-gray-300 mb-2">
                                                                    Discount Type
                                                                </label>
                                                                <select
                                                                    value={paymentForm.discount.type}
                                                                    onChange={(e) => handleDiscountChange('type', e.target.value)}
                                                                    className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200"
                                                                >
                                                                    <option value="PERCENTAGE">Percentage (%)</option>
                                                                    <option value="FIXED_AMOUNT">Fixed Amount (₹)</option>
                                                                </select>
                                                            </div>

                                                            <div>
                                                                <label className="block text-sm font-medium text-gray-300 mb-2">
                                                                    {paymentForm.discount.type === 'PERCENTAGE' ? 'Percentage' : 'Amount'}
                                                                </label>
                                                                <div className="relative">
                                                                    {paymentForm.discount.type === 'FIXED_AMOUNT' && (
                                                                        <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">₹</span>
                                                                    )}
                                                                    <input
                                                                        type="number"
                                                                        min="0"
                                                                        max={paymentForm.discount.type === 'PERCENTAGE' ? 100 : paymentForm.amount}
                                                                        step={paymentForm.discount.type === 'PERCENTAGE' ? 1 : 0.01}
                                                                        value={paymentForm.discount.value || ''}
                                                                        onChange={(e) => handleDiscountChange('value', parseFloat(e.target.value) || 0)}
                                                                        className={`w-full ${paymentForm.discount.type === 'FIXED_AMOUNT' ? 'pl-8' : 'pl-4'} pr-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200`}
                                                                        placeholder="0"
                                                                    />
                                                                    {paymentForm.discount.type === 'PERCENTAGE' && (
                                                                        <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">%</span>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            <div>
                                                                <label className="block text-sm font-medium text-gray-300 mb-2">
                                                                    Reason (Optional)
                                                                </label>
                                                                <input
                                                                    type="text"
                                                                    value={paymentForm.discount.reason || ''}
                                                                    onChange={(e) => handleDiscountChange('reason', e.target.value)}
                                                                    className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200"
                                                                    placeholder="Student discount"
                                                                />
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Payment Preview */}
                                                {previewData && (
                                                    <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                                                        <h4 className="text-sm font-medium text-blue-400 mb-3">Payment Preview</h4>
                                                        <div className="grid grid-cols-3 gap-4 text-sm">
                                                            <div>
                                                                <div className="text-gray-400">Original Amount</div>
                                                                <div className="text-white font-medium">₹{previewData.originalAmount.toLocaleString()}</div>
                                                            </div>
                                                            <div>
                                                                <div className="text-gray-400">Discount</div>
                                                                <div className="text-red-400 font-medium">-₹{previewData.discountAmount.toLocaleString()}</div>
                                                            </div>
                                                            <div>
                                                                <div className="text-gray-400">Final Amount</div>
                                                                <div className="text-green-400 font-medium">₹{previewData.finalAmount.toLocaleString()}</div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Notes */}
                                                <div className="mt-6">
                                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                                        Notes (Optional)
                                                    </label>
                                                    <textarea
                                                        value={paymentForm.notes || ''}
                                                        onChange={(e) => setPaymentForm(prev => ({ ...prev, notes: e.target.value }))}
                                                        rows={3}
                                                        className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all duration-200 resize-none"
                                                        placeholder="Additional payment details..."
                                                    />
                                                </div>

                                                {/* Action Buttons */}
                                                <div className="flex gap-3 mt-6">
                                                    <button
                                                        onClick={handleClose}
                                                        className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-all duration-200"
                                                    >
                                                        Cancel
                                                    </button>
                                                    <button
                                                        onClick={handleRecordPayment}
                                                        disabled={isLoading || paymentForm.amount <= 0}
                                                        className="flex-1 px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 disabled:from-gray-600 disabled:to-gray-700 text-white rounded-lg transition-all duration-200 disabled:cursor-not-allowed"
                                                    >
                                                        {isLoading ? (
                                                            <div className="flex items-center justify-center gap-2">
                                                                <div className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full"></div>
                                                                Recording...
                                                            </div>
                                                        ) : (
                                                            <>
                                                                <i className="ri-save-line mr-2"></i>
                                                                Record Payment
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}

                                    {/* Payment History Mode */}
                                    {mode === 'history' && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="space-y-6"
                                        >
                                            {/* Search and Filters */}
                                            <div className="bg-gray-800/30 rounded-xl p-6">
                                                <h3 className="text-lg font-bold text-white mb-4">Payment History</h3>

                                                <div className="flex gap-4 mb-4">
                                                    <div className="flex-1">
                                                        <input
                                                            type="text"
                                                            value={historyFilters.search || ''}
                                                            onChange={(e) => setHistoryFilters(prev => ({ ...prev, search: e.target.value }))}
                                                            className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200"
                                                            placeholder="Search payments..."
                                                        />
                                                    </div>
                                                    <button
                                                        onClick={() => refetchHistory()}
                                                        className="px-4 py-3 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-lg hover:bg-blue-500/30 transition-all duration-200"
                                                    >
                                                        <i className="ri-refresh-line"></i>
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Payment List */}
                                            <div className="bg-gray-800/30 rounded-xl p-6">
                                                {historyLoading ? (
                                                    <div className="flex items-center justify-center py-12">
                                                        <div className="animate-spin w-8 h-8 border-2 border-gray-600 border-t-blue-400 rounded-full"></div>
                                                        <span className="ml-3 text-gray-400">Loading payment history...</span>
                                                    </div>
                                                ) : paymentHistoryData?.data?.payments?.length ? (
                                                    <div className="space-y-3">
                                                        {paymentHistoryData.data.payments.map((payment: any) => (
                                                            <div key={payment.id} className="p-4 bg-gray-900/50 rounded-lg border border-gray-700/50">
                                                                <div className="flex items-center justify-between mb-3">
                                                                    <div className="flex items-center gap-3">
                                                                        <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                                                                            <i className={`${getPaymentTypeIcon(payment.paymentType)} text-green-400`}></i>
                                                                        </div>
                                                                        <div>
                                                                            <div className="text-white font-medium">₹{payment.finalAmount?.toLocaleString() || payment.amount.toLocaleString()}</div>
                                                                            <div className="text-gray-400 text-sm">{payment.paymentType}</div>
                                                                        </div>
                                                                    </div>
                                                                    <div className="text-right">
                                                                        <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full border text-xs font-medium ${getStatusColor(payment.status)}`}>
                                                                            {payment.status}
                                                                        </div>
                                                                        <div className="text-gray-400 text-xs mt-1">{formatDateTime(payment.createdAt)}</div>
                                                                    </div>
                                                                </div>

                                                                {payment.discountAmount > 0 && (
                                                                    <div className="flex items-center gap-2 mb-2">
                                                                        <i className="ri-price-tag-3-line text-blue-400 text-sm"></i>
                                                                        <span className="text-blue-400 text-sm">
                                                                            Discount: ₹{payment.discountAmount.toLocaleString()}
                                                                            {payment.discountReason && ` (${payment.discountReason})`}
                                                                        </span>
                                                                    </div>
                                                                )}

                                                                {payment.notes && (
                                                                    <div className="text-gray-400 text-sm mt-2">
                                                                        <i className="ri-file-text-line mr-1"></i>
                                                                        {payment.notes}
                                                                    </div>
                                                                )}

                                                                {payment.receiptNumber && (
                                                                    <div className="text-gray-400 text-sm mt-1">
                                                                        <i className="ri-receipt-line mr-1"></i>
                                                                        Receipt: {payment.receiptNumber}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div className="text-center py-12">
                                                        <div className="w-20 h-20 bg-gray-800/50 rounded-full flex items-center justify-center mx-auto mb-4">
                                                            <i className="ri-money-dollar-circle-line text-3xl text-gray-600"></i>
                                                        </div>
                                                        <h3 className="text-xl font-bold text-white mb-2">No Payment History</h3>
                                                        <p className="text-gray-400 mb-6">This member hasn't made any payments yet.</p>
                                                        <button
                                                            onClick={() => setMode('record')}
                                                            className="px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-lg transition-all duration-200"
                                                        >
                                                            <i className="ri-add-line mr-2"></i>
                                                            Record First Payment
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </motion.div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}