'use client';

import { InvoiceStatus, PaymentStatus, PlanScope } from "@/types/types";
import { format } from 'date-fns';
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { api } from '../../trpc';

interface PaymentHistoryFilters {
    status: PaymentStatus[];
    planScope?: PlanScope;
    dateFrom?: string;
    dateTo?: string;
    search: string;
}

interface InvoiceFilters {
    status: InvoiceStatus[];
    planScope?: PlanScope;
    dateFrom?: string;
    dateTo?: string;
    search: string;
}

export default function PaymentHistory() {
    const [activeTab, setActiveTab] = useState<'payments' | 'invoices'>('payments');
    const [paymentFilters, setPaymentFilters] = useState<PaymentHistoryFilters>({
        status: [],
        search: '',
    });
    const [invoiceFilters, setInvoiceFilters] = useState<InvoiceFilters>({
        status: [],
        search: '',
    });
    const [currentPage, setCurrentPage] = useState(0);
    const [selectedPayment, setSelectedPayment] = useState<string | null>(null);
    const [showFilters, setShowFilters] = useState(false);

    const pageSize = 20;

    // Payment history query
    const {
        data: paymentHistoryData,
        isLoading: paymentsLoading,
        refetch: refetchPayments,
    } = api.platform.paymentHistory.getPaymentHistory.useQuery(
        {
            ...paymentFilters,
            limit: pageSize,
            offset: currentPage * pageSize,
        },
        {
            enabled: activeTab === 'payments',
        }
    );

    // Invoice history query
    const {
        data: invoiceHistoryData,
        isLoading: invoicesLoading,
        refetch: refetchInvoices,
    } = api.platform.paymentHistory.getInvoiceHistory.useQuery(
        {
            ...invoiceFilters,
            limit: pageSize,
            offset: currentPage * pageSize,
        },
        {
            enabled: activeTab === 'invoices',
        }
    );

    // Payment details query
    const {
        data: paymentDetailsData,
        isLoading: paymentDetailsLoading,
    } = api.platform.paymentHistory.getPaymentDetails.useQuery(
        { paymentId: selectedPayment! },
        {
            enabled: !!selectedPayment,
        }
    );

    // Export functionality will be handled manually

    // Resend invoice email mutation
    const resendEmailMutation = api.platform.paymentHistory.resendInvoiceEmail.useMutation();

    const currentData = activeTab === 'payments' ? paymentHistoryData : invoiceHistoryData;
    const isLoading = activeTab === 'payments' ? paymentsLoading : invoicesLoading;

    const getStatusColor = (status: PaymentStatus | InvoiceStatus) => {
        switch (status) {
            case PaymentStatus.CAPTURED:
            case InvoiceStatus.PAID:
                return 'text-green-400 bg-green-400/10 border-green-400/20';
            case PaymentStatus.PENDING:
            case InvoiceStatus.GENERATED:
                return 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20';
            case PaymentStatus.AUTHORIZED:
                return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
            case PaymentStatus.FAILED:
                return 'text-red-400 bg-red-400/10 border-red-400/20';
            case PaymentStatus.REFUNDED:
            case InvoiceStatus.REFUNDED:
                return 'text-purple-400 bg-purple-400/10 border-purple-400/20';
            case InvoiceStatus.SENT:
                return 'text-cyan-400 bg-cyan-400/10 border-cyan-400/20';
            default:
                return 'text-gray-400 bg-gray-400/10 border-gray-400/20';
        }
    };

    const getStatusIcon = (status: PaymentStatus | InvoiceStatus) => {
        switch (status) {
            case PaymentStatus.CAPTURED:
            case InvoiceStatus.PAID:
                return 'ri-check-line';
            case PaymentStatus.PENDING:
            case InvoiceStatus.GENERATED:
                return 'ri-time-line';
            case PaymentStatus.AUTHORIZED:
                return 'ri-shield-check-line';
            case PaymentStatus.FAILED:
                return 'ri-close-line';
            case PaymentStatus.REFUNDED:
            case InvoiceStatus.REFUNDED:
                return 'ri-refund-line';
            case InvoiceStatus.SENT:
                return 'ri-mail-send-line';
            default:
                return 'ri-question-line';
        }
    };

    const handleExport = async () => {
        try {
            // For now, export the current data as CSV
            if (activeTab === 'payments' && paymentHistoryData?.data.payments) {
                const csvData = paymentHistoryData.data.payments.map((payment: any) => ({
                    date: format(new Date(payment.createdAt), 'yyyy-MM-dd'),
                    description: payment.planName || 'Subscription Payment',
                    amount: payment.amount,
                    currency: payment.currency,
                    status: payment.status,
                    paymentType: payment.paymentType,
                    paymentId: payment.providerPaymentId || payment.providerOrderId,
                    gymName: payment.gymName || '',
                }));

                const csvContent = convertToCSV(csvData);
                downloadCSV(csvContent, `payment-history-${format(new Date(), 'yyyy-MM-dd')}.csv`);
            }
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Export failed:', error);
        }
    };

    const convertToCSV = (data: any[]) => {
        if (data.length === 0) return '';

        const headers = Object.keys(data[0]);
        const csvRows = [
            headers.join(','),
            ...data.map(row =>
                headers.map(header => {
                    const value = row[header];
                    return typeof value === 'string' && value.includes(',')
                        ? `"${value}"`
                        : value;
                }).join(',')
            )
        ];

        return csvRows.join('\n');
    };

    const downloadCSV = (content: string, filename: string) => {
        const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleDownloadInvoice = async (invoiceId: string) => {
        try {
            // Open the invoice PDF URL directly in a new tab
            const pdfUrl = `/api/invoices/pdf/${invoiceId}`;
            window.open(pdfUrl, '_blank');
        } catch (error) {
            console.error('Failed to download invoice:', error);
        }
    };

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

    const handleResendInvoiceEmail = async (invoiceId: string) => {
        try {
            const result = await resendEmailMutation.mutateAsync({ invoiceId });
            if (result.success) {
                // Show success message
            }
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to resend invoice email:', error);
        }
    };

    const resetFilters = () => {
        if (activeTab === 'payments') {
            setPaymentFilters({ status: [], search: '' });
        } else {
            setInvoiceFilters({ status: [], search: '' });
        }
        setCurrentPage(0);
    };

    const totalPages = currentData?.data.pagination.total
        ? Math.ceil(currentData.data.pagination.total / pageSize)
        : 0;

    return (
        <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-4">
                    <h2 className="text-xl font-bold text-white">Payment & Invoice History</h2>

                    {/* Tab Switcher */}
                    <div className="flex bg-gray-800 rounded-lg p-1">
                        <button
                            onClick={() => {
                                setActiveTab('payments');
                                setCurrentPage(0);
                            }}
                            className={`px-4 py-2 text-sm rounded-md transition-colors ${activeTab === 'payments'
                                ? 'bg-red-600 text-white'
                                : 'text-gray-400 hover:text-white'
                                }`}
                        >
                            Payments
                        </button>
                        <button
                            onClick={() => {
                                setActiveTab('invoices');
                                setCurrentPage(0);
                            }}
                            className={`px-4 py-2 text-sm rounded-md transition-colors ${activeTab === 'invoices'
                                ? 'bg-red-600 text-white'
                                : 'text-gray-400 hover:text-white'
                                }`}
                        >
                            Invoices
                        </button>
                    </div>
                </div>

                <div className="flex items-center space-x-3">
                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded-lg transition-colors"
                    >
                        <i className="ri-filter-line mr-2"></i>
                        Filters
                    </button>

                    {activeTab === 'payments' && (
                        <button
                            onClick={handleExport}
                            disabled={false}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors disabled:opacity-50"
                        >
                            <i className="ri-download-line mr-2"></i>
                            Export CSV
                        </button>
                    )}
                </div>
            </div>

            {/* Filters Panel */}
            <AnimatePresence>
                {showFilters && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="bg-gray-800/30 rounded-lg p-4 mb-6"
                    >
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            {/* Search */}
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-2">
                                    Search
                                </label>
                                <input
                                    type="text"
                                    value={activeTab === 'payments' ? paymentFilters.search : invoiceFilters.search}
                                    onChange={(e) => {
                                        if (activeTab === 'payments') {
                                            setPaymentFilters(prev => ({ ...prev, search: e.target.value }));
                                        } else {
                                            setInvoiceFilters(prev => ({ ...prev, search: e.target.value }));
                                        }
                                        setCurrentPage(0);
                                    }}
                                    placeholder="Search by ID, plan name..."
                                    className="w-full bg-gray-700 text-white text-sm rounded-lg px-3 py-2 border border-gray-600 focus:border-red-600 focus:outline-none"
                                />
                            </div>

                            {/* Status Filter */}
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-2">
                                    Status
                                </label>
                                <select
                                    multiple
                                    value={activeTab === 'payments' ? paymentFilters.status : invoiceFilters.status}
                                    onChange={(e) => {
                                        const values = Array.from(e.target.selectedOptions, option => option.value);
                                        if (activeTab === 'payments') {
                                            setPaymentFilters(prev => ({ ...prev, status: values as PaymentStatus[] }));
                                        } else {
                                            setInvoiceFilters(prev => ({ ...prev, status: values as InvoiceStatus[] }));
                                        }
                                        setCurrentPage(0);
                                    }}
                                    className="w-full bg-gray-700 text-white text-sm rounded-lg px-3 py-2 border border-gray-600 focus:border-red-600 focus:outline-none"
                                >
                                    {activeTab === 'payments' ? (
                                        <>
                                            <option value="CAPTURED">Captured</option>
                                            <option value="PENDING">Pending</option>
                                            <option value="AUTHORIZED">Authorized</option>
                                            <option value="FAILED">Failed</option>
                                            <option value="REFUNDED">Refunded</option>
                                        </>
                                    ) : (
                                        <>
                                            <option value="GENERATED">Generated</option>
                                            <option value="SENT">Sent</option>
                                            <option value="PAID">Paid</option>
                                        </>
                                    )}
                                </select>
                            </div>

                            {/* Date From */}
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-2">
                                    From Date
                                </label>
                                <input
                                    type="date"
                                    value={activeTab === 'payments' ? paymentFilters.dateFrom || '' : invoiceFilters.dateFrom || ''}
                                    onChange={(e) => {
                                        if (activeTab === 'payments') {
                                            setPaymentFilters(prev => ({ ...prev, dateFrom: e.target.value || undefined }));
                                        } else {
                                            setInvoiceFilters(prev => ({ ...prev, dateFrom: e.target.value || undefined }));
                                        }
                                        setCurrentPage(0);
                                    }}
                                    className="w-full bg-gray-700 text-white text-sm rounded-lg px-3 py-2 border border-gray-600 focus:border-red-600 focus:outline-none"
                                />
                            </div>

                            {/* Date To */}
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-2">
                                    To Date
                                </label>
                                <input
                                    type="date"
                                    value={activeTab === 'payments' ? paymentFilters.dateTo || '' : invoiceFilters.dateTo || ''}
                                    onChange={(e) => {
                                        if (activeTab === 'payments') {
                                            setPaymentFilters(prev => ({ ...prev, dateTo: e.target.value || undefined }));
                                        } else {
                                            setInvoiceFilters(prev => ({ ...prev, dateTo: e.target.value || undefined }));
                                        }
                                        setCurrentPage(0);
                                    }}
                                    className="w-full bg-gray-700 text-white text-sm rounded-lg px-3 py-2 border border-gray-600 focus:border-red-600 focus:outline-none"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end mt-4">
                            <button
                                onClick={resetFilters}
                                className="px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white text-sm rounded-lg transition-colors"
                            >
                                Reset Filters
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Summary Cards */}
            {activeTab === 'payments' && paymentHistoryData?.data.summary && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                    <div className="bg-gradient-to-br from-green-600/10 to-green-800/10 border border-green-600/20 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-2xl font-bold text-white">
                                    ₹{paymentHistoryData.data.summary.totalPaid.toFixed(2)}
                                </div>
                                <div className="text-green-400 text-sm font-medium">Total Paid</div>
                            </div>
                            <i className="ri-money-dollar-circle-line text-green-400 text-2xl"></i>
                        </div>
                    </div>

                    <div className="bg-gradient-to-br from-yellow-600/10 to-yellow-800/10 border border-yellow-600/20 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-2xl font-bold text-white">
                                    ₹{paymentHistoryData.data.summary.totalPending.toFixed(2)}
                                </div>
                                <div className="text-yellow-400 text-sm font-medium">Pending</div>
                            </div>
                            <i className="ri-time-line text-yellow-400 text-2xl"></i>
                        </div>
                    </div>

                    <div className="bg-gradient-to-br from-red-600/10 to-red-800/10 border border-red-600/20 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-2xl font-bold text-white">
                                    ₹{paymentHistoryData.data.summary.totalFailed.toFixed(2)}
                                </div>
                                <div className="text-red-400 text-sm font-medium">Failed</div>
                            </div>
                            <i className="ri-close-circle-line text-red-400 text-2xl"></i>
                        </div>
                    </div>

                    <div className="bg-gradient-to-br from-blue-600/10 to-blue-800/10 border border-blue-600/20 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-2xl font-bold text-white">
                                    {paymentHistoryData.data.summary.totalTransactions}
                                </div>
                                <div className="text-blue-400 text-sm font-medium">Total Transactions</div>
                            </div>
                            <i className="ri-file-list-line text-blue-400 text-2xl"></i>
                        </div>
                    </div>
                </div>
            )}

            {/* Loading State */}
            {isLoading && (
                <div className="flex items-center justify-center py-12">
                    <div className="animate-spin w-8 h-8 border-2 border-gray-600 border-t-red-400 rounded-full"></div>
                    <span className="ml-3 text-gray-400">Loading {activeTab}...</span>
                </div>
            )}

            {/* Data Table */}
            {!isLoading && currentData?.data && (
                <>
                    <div className="bg-gray-800/30 rounded-lg overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-700/50">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                                            Date
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                                            {activeTab === 'payments' ? 'Description' : 'Invoice'}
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
                                    {activeTab === 'payments' && 'payments' in currentData.data &&
                                        currentData.data.payments.map((payment: any, index: number) => (
                                            <motion.tr
                                                key={payment.id}
                                                initial={{ opacity: 0, y: 20 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ delay: index * 0.05 }}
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
                                                    <div className="text-xs text-gray-400">
                                                        {payment.paymentType}
                                                    </div>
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
                                                        <button
                                                            onClick={() => setSelectedPayment(payment.id)}
                                                            className="text-gray-400 hover:text-gray-300 transition-colors"
                                                            title="View Details"
                                                        >
                                                            <i className="ri-eye-line"></i>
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

                                    {activeTab === 'invoices' && 'invoices' in currentData.data &&
                                        currentData.data.invoices.map((invoice: any, index: number) => (
                                            <motion.tr
                                                key={invoice.id}
                                                initial={{ opacity: 0, y: 20 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ delay: index * 0.05 }}
                                                className="hover:bg-gray-700/30 transition-colors"
                                            >
                                                <td className="px-4 py-4 whitespace-nowrap">
                                                    <div className="text-sm text-white">
                                                        {format(new Date(invoice.createdAt), 'MMM dd, yyyy')}
                                                    </div>
                                                    <div className="text-xs text-gray-400">
                                                        {invoice.invoiceNumber}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4">
                                                    <div className="text-sm font-medium text-white">
                                                        {invoice.description || 'Invoice'}
                                                    </div>
                                                    {invoice.gym && (
                                                        <div className="text-xs text-gray-400">{invoice.gym.name}</div>
                                                    )}
                                                </td>
                                                <td className="px-4 py-4 whitespace-nowrap">
                                                    <div className="text-sm font-bold text-white">
                                                        ₹{invoice.totalAmount.toFixed(2)}
                                                    </div>
                                                    <div className="text-xs text-gray-400">
                                                        {invoice.currency}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4 whitespace-nowrap">
                                                    <div className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(invoice.status)}`}>
                                                        <i className={`${getStatusIcon(invoice.status)} text-xs`}></i>
                                                        <span>{invoice.status}</span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4 whitespace-nowrap text-sm">
                                                    <div className="flex items-center space-x-2">
                                                        <button
                                                            onClick={() => handleDownloadInvoice(invoice.id)}
                                                            className="text-blue-400 hover:text-blue-300 transition-colors"
                                                            title="Download Invoice"
                                                        >
                                                            <i className="ri-download-line"></i>
                                                        </button>
                                                        {invoice.status === InvoiceStatus.GENERATED && (
                                                            <button
                                                                onClick={() => handleResendInvoiceEmail(invoice.id)}
                                                                disabled={resendEmailMutation.isLoading}
                                                                className="text-green-400 hover:text-green-300 transition-colors disabled:opacity-50"
                                                                title="Resend Email"
                                                            >
                                                                <i className="ri-mail-send-line"></i>
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </motion.tr>
                                        ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Empty State */}
                        {currentData.data && (
                            (activeTab === 'payments' && 'payments' in currentData.data && currentData.data.payments.length === 0) ||
                            (activeTab === 'invoices' && 'invoices' in currentData.data && currentData.data.invoices.length === 0)
                        ) && (
                                <div className="text-center py-12">
                                    <i className="ri-file-list-line text-gray-600 text-4xl mb-4"></i>
                                    <h3 className="text-lg font-semibold text-gray-400 mb-2">
                                        No {activeTab} found
                                    </h3>
                                    <p className="text-gray-500">
                                        No {activeTab} match the selected filters
                                    </p>
                                </div>
                            )}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-between mt-6">
                            <div className="text-sm text-gray-400">
                                Showing {currentPage * pageSize + 1} to{' '}
                                {Math.min((currentPage + 1) * pageSize, currentData.data.pagination.total)} of{' '}
                                {currentData.data.pagination.total} results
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
                </>
            )}

            {/* Payment Details Modal */}
            <AnimatePresence>
                {selectedPayment && paymentDetailsData && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                        onClick={() => setSelectedPayment(null)}
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-gray-900 rounded-xl border border-gray-800 p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-xl font-bold text-white">Payment Details</h3>
                                <button
                                    onClick={() => setSelectedPayment(null)}
                                    className="text-gray-400 hover:text-white transition-colors"
                                >
                                    <i className="ri-close-line text-xl"></i>
                                </button>
                            </div>

                            {paymentDetailsLoading ? (
                                <div className="flex items-center justify-center py-8">
                                    <div className="animate-spin w-6 h-6 border-2 border-gray-600 border-t-red-400 rounded-full"></div>
                                    <span className="ml-3 text-gray-400">Loading details...</span>
                                </div>
                            ) : paymentDetailsData?.data && (
                                <div className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-400 mb-1">
                                                Payment ID
                                            </label>
                                            <div className="text-white">{paymentDetailsData.data.id}</div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-400 mb-1">
                                                Amount
                                            </label>
                                            <div className="text-white font-bold">
                                                ₹{paymentDetailsData.data.amount.toFixed(2)}
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-400 mb-1">
                                                Status
                                            </label>
                                            <div className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(paymentDetailsData.data.status as PaymentStatus | InvoiceStatus)}`}>
                                                <i className={`${getStatusIcon(paymentDetailsData.data.status as PaymentStatus | InvoiceStatus)} text-xs`}></i>
                                                <span>{paymentDetailsData.data.status}</span>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-400 mb-1">
                                                Payment Type
                                            </label>
                                            <div className="text-white">{paymentDetailsData.data.paymentType}</div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-400 mb-1">
                                                Provider Payment ID
                                            </label>
                                            <div className="text-white text-sm">
                                                {paymentDetailsData.data.providerPaymentId || 'N/A'}
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-400 mb-1">
                                                Created At
                                            </label>
                                            <div className="text-white">
                                                {format(new Date(paymentDetailsData.data.createdAt), 'PPpp')}
                                            </div>
                                        </div>
                                    </div>

                                    {paymentDetailsData.data.notes && (
                                        <div>
                                            <label className="block text-sm font-medium text-gray-400 mb-1">
                                                Notes
                                            </label>
                                            <div className="text-white bg-gray-800/50 rounded-lg p-3">
                                                {paymentDetailsData.data.notes}
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex justify-end space-x-3 pt-4 border-t border-gray-800">
                                        <button
                                            onClick={() => handleDownloadReceipt(paymentDetailsData.data.id)}
                                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors"
                                        >
                                            <i className="ri-download-line mr-2"></i>
                                            Download Receipt
                                        </button>
                                        {paymentDetailsData.data.invoice && (
                                            <button
                                                onClick={() => paymentDetailsData.data.invoice && handleDownloadInvoice(paymentDetailsData.data.invoice.id)}
                                                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg transition-colors"
                                            >
                                                <i className="ri-file-text-line mr-2"></i>
                                                Download Invoice
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
