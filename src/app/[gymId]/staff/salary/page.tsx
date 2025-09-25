
import BenefitsOverview from '@/components/staff/salary/BenefitsOverview';
import PayrollHistory from '@/components/staff/salary/PayrollHistory';
import SalaryHeader from '@/components/staff/salary/SalaryHeader';
import SalaryOverview from '@/components/staff/salary/SalaryOverview';

export default function SalaryPage() {
  return (
    <div>
      <div className="space-y-6">
        <SalaryHeader />
        <SalaryOverview />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <PayrollHistory />
          <BenefitsOverview />
        </div>
      </div>
    </div>
  );
}
