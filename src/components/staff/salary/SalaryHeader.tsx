
'use client';

export type PeriodFilter = 'current_month' | 'last_month' | 'quarter' | 'year' | 'all';

interface SalaryHeaderProps {
  selectedPeriod: PeriodFilter;
  onPeriodChange: (period: PeriodFilter) => void;
}

export default function SalaryHeader({
  selectedPeriod,
  onPeriodChange
}: SalaryHeaderProps) {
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
            View your salary information, payroll history, and benefits
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedPeriod}
            onChange={(e) => onPeriodChange(e.target.value as PeriodFilter)}
            className="bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2 pr-8 focus:outline-none focus:ring-2 focus:ring-red-500"
          >
            <option value="current_month">Current Month</option>
            <option value="last_month">Last Month</option>
            <option value="quarter">This Quarter</option>
            <option value="year">This Year</option>
            <option value="all">All Time</option>
          </select>
        </div>
      </div>
    </div>
  );
}
