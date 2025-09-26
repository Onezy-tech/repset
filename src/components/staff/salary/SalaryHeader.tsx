
'use client';

import { api } from '@/trpc';
import { PayrollRecord, PayrollStatus } from '@/types/staff-payroll';
import { useUser } from '@clerk/nextjs';
import { useParams } from 'next/navigation';
import { useSalaryNotifications } from '../../../hooks/useSalaryNotifications';

export type PeriodFilter = 'current_month' | 'last_month' | 'quarter' | 'year' | 'all';

interface SalaryHeaderProps {
  selectedPeriod: PeriodFilter;
  onPeriodChange: (period: PeriodFilter) => void;
  currentPayrollRecord?: PayrollRecord | null;
  isLoading?: boolean;
}

export default function SalaryHeader({
  selectedPeriod,
  onPeriodChange,
  currentPayrollRecord,
  isLoading = false
}: SalaryHeaderProps) {
  const params = useParams();
  const { user } = useUser();
  const gymId = params?.gymId as string;

  // Salary notifications
  const { notify } = useSalaryNotifications({
    onDownloadPayslip: (payPeriod) => {
      // This will be handled by the download button click
      console.log('Download payslip for period:', payPeriod);
    }
  });

  // Download payslip mutation
  const downloadPayslipMutation = api.gym.staffSalary.downloadPayslip.useMutation({
    onSuccess: (data, variables) => {
      if (data?.data?.payslipUrl) {
        const payPeriod = formatPayPeriod(currentPayrollRecord);
        notify.payslipGenerated(payPeriod);

        // Open the PDF in a new tab/window for download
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

  const handleDownloadPayslip = () => {
    if (!gymId) {
      notify.validationError('Unable to identify the gym context');
      return;
    }

    if (!user) {
      notify.validationError('Please log in to download payslips');
      return;
    }

    if (!currentPayrollRecord) {
      notify.validationError('No payroll record available for the selected period');
      return;
    }

    // Only allow download for approved or paid payrolls
    if (currentPayrollRecord.status !== PayrollStatus.APPROVED &&
      currentPayrollRecord.status !== PayrollStatus.PAID) {
      notify.validationError('Payslip is only available for approved or paid payroll records');
      return;
    }

    // Show loading notification
    notify.payslipGenerating();

    downloadPayslipMutation.mutate({
      gymId,
      payrollId: currentPayrollRecord.id
    });
  };

  const formatPayPeriod = (record?: PayrollRecord | null) => {
    if (!record) return 'Unknown Period';

    const start = new Date(record.payPeriodStart);
    const end = new Date(record.payPeriodEnd);

    if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
      return start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }

    return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
  };

  const getPeriodLabel = (period: PeriodFilter) => {
    switch (period) {
      case 'current_month':
        return 'Current Month';
      case 'last_month':
        return 'Last Month';
      case 'quarter':
        return 'This Quarter';
      case 'year':
        return 'This Year';
      case 'all':
        return 'All Time';
      default:
        return 'Current Month';
    }
  };

  const isDownloadDisabled = () => {
    return (
      isLoading ||
      downloadPayslipMutation.isPending ||
      !currentPayrollRecord ||
      (currentPayrollRecord.status !== PayrollStatus.APPROVED &&
        currentPayrollRecord.status !== PayrollStatus.PAID)
    );
  };

  const getDownloadButtonText = () => {
    if (downloadPayslipMutation.isPending) {
      return 'Generating...';
    }
    if (!currentPayrollRecord) {
      return 'No Payslip Available';
    }
    if (currentPayrollRecord.status === PayrollStatus.DRAFT ||
      currentPayrollRecord.status === PayrollStatus.CALCULATED) {
      return 'Payslip Pending';
    }
    return 'Download Payslip';
  };

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <div className="w-8 h-8 flex items-center justify-center">
              <i className="ri-money-dollar-circle-line text-2xl text-red-500"></i>
            </div>
            Salary & Payroll
          </h1>
          <p className="text-gray-400 mt-1">
            Manage your salary, benefits, and tax documents
            {currentPayrollRecord && (
              <span className="ml-2 text-sm">
                • {formatPayPeriod(currentPayrollRecord)}
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedPeriod}
            onChange={(e) => onPeriodChange(e.target.value as PeriodFilter)}
            disabled={isLoading}
            className="bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2 pr-8 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <option value="current_month">Current Month</option>
            <option value="last_month">Last Month</option>
            <option value="quarter">This Quarter</option>
            <option value="year">This Year</option>
            <option value="all">All Time</option>
          </select>

          <button
            onClick={handleDownloadPayslip}
            disabled={isDownloadDisabled()}
            className="bg-red-600 hover:bg-red-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg flex items-center gap-2 whitespace-nowrap transition-colors"
            title={
              !currentPayrollRecord
                ? 'No payroll record available for selected period'
                : currentPayrollRecord.status === PayrollStatus.DRAFT || currentPayrollRecord.status === PayrollStatus.CALCULATED
                  ? 'Payslip will be available once payroll is approved'
                  : 'Download payslip for current period'
            }
          >
            <div className="w-4 h-4 flex items-center justify-center">
              {downloadPayslipMutation.isPending ? (
                <i className="ri-loader-line animate-spin"></i>
              ) : (
                <i className="ri-download-line"></i>
              )}
            </div>
            {getDownloadButtonText()}
          </button>
        </div>
      </div>
    </div>
  );
}
