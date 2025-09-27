
'use client';

import { formatCurrency, formatDate } from '@/lib/format-utils';
import { api } from '@/trpc';
import { PAYROLL_STATUS_LABELS, PayrollRecord, PayrollStatus } from '@/types/staff-payroll';
import { useUser } from '@clerk/nextjs';
import { useParams } from 'next/navigation';
import { useState } from 'react';

interface PayrollFilters {
  status?: PayrollStatus[];
}

function LoadingState() {
  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg">
      <div className="p-6 border-b border-gray-800">
        <h2 className="text-lg font-semibold text-white flex items-center gap-3">
          <div className="w-6 h-6 flex items-center justify-center">
            <i className="ri-history-line text-red-500"></i>
          </div>
          Payroll History
        </h2>
      </div>
      <div className="p-6">
        <div className="space-y-4">
          {[...Array(3)].map((_, index) => (
            <div key={index} className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 animate-pulse">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <div className="w-32 h-5 bg-gray-700 rounded mb-2"></div>
                  <div className="w-24 h-4 bg-gray-700 rounded"></div>
                </div>
                <div className="w-16 h-6 bg-gray-700 rounded-full"></div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i}>
                    <div className="w-16 h-4 bg-gray-700 rounded mb-1"></div>
                    <div className="w-20 h-5 bg-gray-700 rounded"></div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ErrorState({ error, onRetry }: { error: any; onRetry: () => void }) {
  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg">
      <div className="p-6 border-b border-gray-800">
        <h2 className="text-lg font-semibold text-white flex items-center gap-3">
          <div className="w-6 h-6 flex items-center justify-center">
            <i className="ri-history-line text-red-500"></i>
          </div>
          Payroll History
        </h2>
      </div>
      <div className="p-6">
        <div className="bg-red-900/20 border border-red-800 rounded-lg p-6 text-center">
          <div className="w-16 h-16 bg-red-500/20 rounded-lg flex items-center justify-center mx-auto mb-4">
            <i className="ri-error-warning-line text-2xl text-red-400"></i>
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">Unable to load payroll history</h3>
          <p className="text-gray-400 mb-6">
            {error?.data?.code === 'FORBIDDEN' 
              ? 'You do not have permission to view payroll records.'
              : 'Something went wrong while loading your payroll history. Please try again.'}
          </p>
          {error?.data?.code !== 'FORBIDDEN' && (
            <button
              onClick={onRetry}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Try Again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg">
      <div className="p-6 border-b border-gray-800">
        <h2 className="text-lg font-semibold text-white flex items-center gap-3">
          <div className="w-6 h-6 flex items-center justify-center">
            <i className="ri-history-line text-red-500"></i>
          </div>
          Payroll History
        </h2>
      </div>
      <div className="p-6">
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-8 text-center">
          <div className="w-16 h-16 bg-gray-500/20 rounded-lg flex items-center justify-center mx-auto mb-4">
            <i className="ri-file-list-line text-2xl text-gray-500"></i>
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">No Payroll Records Found</h3>
          <p className="text-gray-400">
            Your payroll records will appear here once they are processed.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function PayrollHistory() {
  const params = useParams();
  const { user } = useUser();
  const gymId = params?.gymId as string;

  const [filters, setFilters] = useState<PayrollFilters>({});
  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = 10;

  // Fetch payroll history data
  const {
    data: payrollData,
    isLoading,
    error,
    refetch
  } = api.gym.staffSalary.getPayrollHistory.useQuery(
    {
      gymId,
      filters: {
        status: filters.status
      },
      pagination: {
        limit: pageSize,
        offset: currentPage * pageSize
      }
    },
    {
      enabled: !!gymId && !!user,
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    }
  );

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

  if (isLoading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState error={error} onRetry={() => refetch()} />;
  }

  const records = payrollData?.data?.records || [];

  if (records.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg">
      <div className="p-6 border-b border-gray-800">
        <h2 className="text-lg font-semibold text-white flex items-center gap-3">
          <div className="w-6 h-6 flex items-center justify-center">
            <i className="ri-history-line text-red-500"></i>
          </div>
          Payroll History
        </h2>
      </div>

      <div className="p-6">
        <div className="space-y-4">
          {records.slice(0, 5).map((record) => (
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
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
