
'use client';

import { useStaffRealtimeSalary } from '@/hooks/useRealtimeSalary';
import { formatCurrency, formatDate } from '@/lib/format-utils';
import { api } from '@/trpc';
import { PAYROLL_STATUS_LABELS, PayrollRecord, PayrollStatus } from '@/types/staff-payroll';
import { useUser } from '@clerk/nextjs';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSalaryNotifications } from '../../../hooks/useSalaryNotifications';
import { SalaryErrorWrapper } from './SalaryErrorWrapper';
import { PeriodFilter } from './SalaryHeader';

interface PayrollFilters {
  period?: PeriodFilter;
  status?: PayrollStatus[];
}

export default function PayrollHistory() {
  const params = useParams();
  const { user } = useUser();
  const gymId = params?.gymId as string;

  const [filters, setFilters] = useState<PayrollFilters>({ period: 'all' });
  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = 10;

  // Real-time salary updates
  const realtimeSalary = useStaffRealtimeSalary(gymId);

  // Salary notifications
  const { notify } = useSalaryNotifications({
    onDownloadPayslip: (payPeriod) => {
      // Find the payroll record for this period and download
      const record = records.find(r => formatPayPeriod(r) === payPeriod);
      if (record) {
        handleDownloadPayslip(record.id);
      }
    },
    onRetryLoad: (component) => {
      if (component === 'Payroll History') {
        refetch();
      }
    }
  });

  // Calculate date range based on selected period
  const getDateRange = (period: string) => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    switch (period) {
      case 'current_month':
        return {
          start: new Date(currentYear, currentMonth, 1),
          end: new Date(currentYear, currentMonth + 1, 0)
        };
      case 'last_month':
        return {
          start: new Date(currentYear, currentMonth - 1, 1),
          end: new Date(currentYear, currentMonth, 0)
        };
      case 'quarter':
        const quarterStart = Math.floor(currentMonth / 3) * 3;
        return {
          start: new Date(currentYear, quarterStart, 1),
          end: new Date(currentYear, quarterStart + 3, 0)
        };
      case 'year':
        return {
          start: new Date(currentYear, 0, 1),
          end: new Date(currentYear, 11, 31)
        };
      default:
        return undefined;
    }
  };

  // Fetch payroll history data
  const {
    data: payrollData,
    isLoading,
    error,
    refetch,
    isRefetching
  } = api.gym.staffSalary.getPayrollHistory.useQuery(
    {
      gymId,
      filters: {
        payPeriod: getDateRange(filters.period || 'all'),
        status: filters.status
      },
      pagination: {
        limit: pageSize,
        offset: currentPage * pageSize
      }
    },
    {
      enabled: !!gymId && !!user,
      retry: (failureCount: number, error: any) => {
        return failureCount < 2 && error.data?.code !== 'FORBIDDEN';
      },
      refetchInterval: realtimeSalary.isConnected ? false : 30000, // Only poll if WebSocket is not connected
      staleTime: 10000, // Consider data stale after 10 seconds
      onError: (error: any) => {
        if (error.data?.code !== 'FORBIDDEN') {
          notify.dataLoadError('Payroll History', error.message || 'Please try again later');
        }
      }
    }
  );

  // Show real-time connection status and payroll updates
  useEffect(() => {
    if (realtimeSalary.connectionError) {
      notify.connectionLost();
    } else if (realtimeSalary.isConnected) {
      notify.connectionEstablished();
    }
  }, [realtimeSalary.connectionError, realtimeSalary.isConnected, notify]);

  // Download payslip mutation
  const downloadPayslipMutation = api.gym.staffSalary.downloadPayslip.useMutation({
    onSuccess: (data, variables) => {
      if (data?.data?.payslipUrl) {
        const record = records.find(r => r.id === variables.payrollId);
        const payPeriod = record ? formatPayPeriod(record) : 'Unknown Period';

        notify.payslipGenerated(payPeriod);

        // Open the PDF in a new tab/window for download
        // The API route will handle the actual PDF generation and serving
        window.open(data.data.payslipUrl, '_blank');
      } else {
        notify.payslipError('No PDF URL received from server');
      }
    },
    onError: (error, variables) => {
      console.error('Payslip download error:', error);

      // Handle specific error types
      if (error.data?.code === 'FORBIDDEN') {
        notify.permissionDenied('download payslip');
      } else if (error.data?.code === 'NOT_FOUND') {
        notify.payslipError('The requested payroll record could not be found');
      } else if (error.data?.code === 'INTERNAL_SERVER_ERROR') {
        notify.payslipError('Server error. Please try again later');
      } else {
        notify.payslipError(error.message || 'An unexpected error occurred. Please try again');
      }
    }
  });

  const handleDownloadPayslip = (payrollId: string) => {
    if (!gymId) {
      notify.validationError('Unable to identify the gym context');
      return;
    }

    if (!user) {
      notify.validationError('Please log in to download payslips');
      return;
    }

    // Show loading notification
    notify.payslipGenerating();

    downloadPayslipMutation.mutate({ gymId, payrollId });
  };

  const handleFilterChange = (newFilters: Partial<PayrollFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
    setCurrentPage(0); // Reset to first page when filters change
  };

  const getStatusColor = (status: PayrollStatus) => {
    switch (status) {
      case PayrollStatus.PAID:
        return 'bg-green-500/20 text-green-400';
      case PayrollStatus.APPROVED:
        return 'bg-blue-500/20 text-blue-400';
      case PayrollStatus.CALCULATED:
        return 'bg-yellow-500/20 text-yellow-400';
      case PayrollStatus.DISPUTED:
        return 'bg-red-500/20 text-red-400';
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  const formatPayPeriod = (record: PayrollRecord) => {
    const start = new Date(record.payPeriodStart);
    const end = new Date(record.payPeriodEnd);

    if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
      return start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }

    return `${formatDate(start)} - ${formatDate(end)}`;
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg">
        <div className="p-6 border-b border-gray-800">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white flex items-center gap-3">
              <div className="w-6 h-6 flex items-center justify-center">
                <i className="ri-history-line text-red-500"></i>
              </div>
              Payroll History
            </h2>
            <div className="animate-pulse w-16 h-6 bg-gray-700 rounded"></div>
          </div>
        </div>

        <div className="p-6">
          <div className="space-y-4">
            {[...Array(5)].map((_, index) => (
              <div key={index} className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 animate-pulse">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <div className="w-32 h-5 bg-gray-700 rounded mb-2"></div>
                    <div className="w-24 h-4 bg-gray-700 rounded"></div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-6 bg-gray-700 rounded-full"></div>
                    <div className="w-8 h-8 bg-gray-700 rounded"></div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i}>
                      <div className="w-16 h-4 bg-gray-700 rounded mb-1"></div>
                      <div className="w-20 h-5 bg-gray-700 rounded"></div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 pt-3 border-t border-gray-700">
                  <div className="w-32 h-3 bg-gray-700 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg">
        <div className="p-6 border-b border-gray-800">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white flex items-center gap-3">
              <div className="w-6 h-6 flex items-center justify-center">
                <i className="ri-history-line text-red-500"></i>
              </div>
              Payroll History
            </h2>
          </div>
        </div>

        <div className="p-6">
          <div className="bg-red-900/20 border border-red-800 rounded-lg p-6 text-center">
            <i className="ri-error-warning-line text-4xl text-red-400 mb-4"></i>
            <h3 className="text-lg font-semibold text-red-400 mb-2">Failed to Load Payroll History</h3>
            <p className="text-red-300 mb-4">
              {error.message || 'Unable to retrieve your payroll records. Please try again.'}
            </p>
            <button
              onClick={() => refetch()}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
            >
              <i className="ri-refresh-line mr-2"></i>
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const records = payrollData?.data?.records || [];
  const total = payrollData?.data?.total || 0;
  const totalPages = Math.ceil(total / pageSize);

  return (
    <SalaryErrorWrapper
      context={{
        operation: 'getPayrollHistory',
        component: 'PayrollHistory',
        gymId
      }}
      isLoading={isLoading}
      error={error}
      isEmpty={records.length === 0}
      emptyState={{
        title: 'No Payroll Records Found',
        description: filters.period !== 'all' || filters.status
          ? 'No payroll records match your current filters. Try adjusting the filters above.'
          : 'Your payroll records will appear here once they are processed.',
        icon: 'ri-file-list-line'
      }}
      loadingState={{
        message: 'Loading payroll history...',
        rows: 5
      }}
      onRetry={() => refetch()}
      onReset={() => {
        setFilters({ period: 'all' });
        setCurrentPage(0);
        refetch();
      }}
    >
      <PayrollHistoryContent
        records={records}
        total={total}
        totalPages={totalPages}
        currentPage={currentPage}
        pageSize={pageSize}
        filters={filters}
        isRefetching={isRefetching}
        handleFilterChange={handleFilterChange}
        handleDownloadPayslip={handleDownloadPayslip}
        downloadPayslipMutation={downloadPayslipMutation}
        setCurrentPage={setCurrentPage}
        getStatusColor={getStatusColor}
        formatPayPeriod={formatPayPeriod}
      />
    </SalaryErrorWrapper>
  );
}

// Separate component for the actual content
function PayrollHistoryContent({
  records,
  total,
  totalPages,
  currentPage,
  pageSize,
  filters,
  isRefetching,
  handleFilterChange,
  handleDownloadPayslip,
  downloadPayslipMutation,
  setCurrentPage,
  getStatusColor,
  formatPayPeriod
}: {
  records: PayrollRecord[];
  total: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  filters: PayrollFilters;
  isRefetching: boolean;
  handleFilterChange: (newFilters: Partial<PayrollFilters>) => void;
  handleDownloadPayslip: (payrollId: string) => void;
  downloadPayslipMutation: any;
  setCurrentPage: (page: number | ((prev: number) => number)) => void;
  getStatusColor: (status: PayrollStatus) => string;
  formatPayPeriod: (record: PayrollRecord) => string;
}) {
  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg">
      <div className="p-6 border-b border-gray-800">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white flex items-center gap-3">
            <div className="w-6 h-6 flex items-center justify-center">
              <i className="ri-history-line text-red-500"></i>
            </div>
            Payroll History
          </h2>
          {isRefetching && (
            <div className="text-blue-400 text-sm flex items-center gap-2">
              <i className="ri-refresh-line animate-spin"></i>
              Updating...
            </div>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-400">Period:</label>
            <select
              value={filters.period || 'all'}
              onChange={(e) => handleFilterChange({ period: e.target.value as any })}
              className="bg-gray-800 border border-gray-700 rounded px-3 py-1 text-sm text-white focus:outline-none focus:border-red-500"
            >
              <option value="all">All Time</option>
              <option value="current_month">Current Month</option>
              <option value="last_month">Last Month</option>
              <option value="quarter">This Quarter</option>
              <option value="year">This Year</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-400">Status:</label>
            <select
              value={filters.status?.[0] || ''}
              onChange={(e) => handleFilterChange({
                status: e.target.value ? [e.target.value as PayrollStatus] : undefined
              })}
              className="bg-gray-800 border border-gray-700 rounded px-3 py-1 text-sm text-white focus:outline-none focus:border-red-500"
            >
              <option value="">All Status</option>
              {Object.values(PayrollStatus).map(status => (
                <option key={status} value={status}>
                  {PAYROLL_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="p-6">
        <div className="space-y-4">
          {records.map((record) => (
            <div key={record.id} className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 hover:bg-gray-800/70 transition-colors">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-medium text-white">{formatPayPeriod(record)}</h3>
                  <p className="text-sm text-gray-400">Pay Date: {formatDate(record.payDate)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(record.status)}`}>
                    {PAYROLL_STATUS_LABELS[record.status]}
                  </span>
                  <button
                    onClick={() => handleDownloadPayslip(record.id)}
                    disabled={downloadPayslipMutation.isPending}
                    className="text-red-400 hover:text-red-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    title={downloadPayslipMutation.isPending ? "Generating payslip..." : "Download Payslip"}
                  >
                    <div className="w-4 h-4 flex items-center justify-center">
                      {downloadPayslipMutation.isPending ? (
                        <i className="ri-loader-line animate-spin"></i>
                      ) : (
                        <i className="ri-download-line"></i>
                      )}
                    </div>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-gray-400">Gross Pay</p>
                  <p className="text-white font-medium">{formatCurrency(record.grossPay)}</p>
                </div>
                <div>
                  <p className="text-gray-400">Deductions</p>
                  <p className="text-white font-medium">{formatCurrency(record.totalDeductions)}</p>
                </div>
                <div>
                  <p className="text-gray-400">Net Pay</p>
                  <p className="text-green-400 font-medium">{formatCurrency(record.netPay)}</p>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-gray-700">
                <p className="text-xs text-gray-500">Payroll ID: {record.id}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-700">
            <div className="text-sm text-gray-400">
              Showing {currentPage * pageSize + 1} to {Math.min((currentPage + 1) * pageSize, total)} of {total} records
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(0, prev - 1))}
                disabled={currentPage === 0}
                className="px-3 py-1 bg-gray-800 border border-gray-700 rounded text-sm text-white hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <i className="ri-arrow-left-line"></i>
              </button>

              <span className="text-sm text-gray-400">
                Page {currentPage + 1} of {totalPages}
              </span>

              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages - 1, prev + 1))}
                disabled={currentPage >= totalPages - 1}
                className="px-3 py-1 bg-gray-800 border border-gray-700 rounded text-sm text-white hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <i className="ri-arrow-right-line"></i>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
