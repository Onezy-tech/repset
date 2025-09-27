
'use client';

import BenefitsOverview from '@/components/staff/salary/BenefitsOverview';
import PayrollHistory from '@/components/staff/salary/PayrollHistory';
import SalaryHeader, { PeriodFilter } from '@/components/staff/salary/SalaryHeader';
import SalaryOverview from '@/components/staff/salary/SalaryOverview';
import { useState } from 'react';

export default function SalaryPage() {
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodFilter>('current_month');

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white">
      <div className="container mx-auto px-4 py-8">
        <div className="space-y-6">
          <SalaryHeader
            selectedPeriod={selectedPeriod}
            onPeriodChange={setSelectedPeriod}
          />
          <SalaryOverview />
          <div className="grid grid-cols-1 gap-6">
            <PayrollHistory />
            <BenefitsOverview />
          </div>
        </div>
      </div>
    </div>
  );
}
