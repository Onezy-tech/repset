
import BenefitsOverview from '@/components/staff/salary/BenefitsOverview';
import PayrollHistory from '@/components/staff/salary/PayrollHistory';
import SalaryHeader from '@/components/staff/salary/SalaryHeader';
import SalaryOverview from '@/components/staff/salary/SalaryOverview';
import TaxDocuments from '@/components/staff/salary/TaxDocuments';

export default function SalaryPage() {
  return (
    <div>
      <div className="space-y-6">
        <SalaryHeader />
        <SalaryOverview />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <PayrollHistory />
          <TaxDocuments />
        </div>
        <BenefitsOverview />
      </div>
    </div>
  );
}
