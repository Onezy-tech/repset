
'use client';

import MemberLayout from '@/components/member/MemberLayout';
import SubscriptionHeader from '@/components/member/subscription/SubscriptionHeader';
import CurrentPlan from '@/components/member/subscription/CurrentPlan';
import BillingHistory from '@/components/member/subscription/BillingHistory';
import PaymentMethods from '@/components/member/subscription/PaymentMethods';
import PlanComparison from '@/components/member/subscription/PlanComparison';
import UsageStats from '@/components/member/subscription/UsageStats';
import ReferralProgram from '@/components/member/subscription/ReferralProgram';

export default function SubscriptionPage() {
  return (
    <MemberLayout>
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-gray-950">
        <div className="space-y-8 p-6">
          <SubscriptionHeader />
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <CurrentPlan />
              <BillingHistory />
              <PlanComparison />
            </div>
            
            <div className="space-y-6">
              <PaymentMethods />
              <UsageStats />
              <ReferralProgram />
            </div>
          </div>
        </div>
      </div>
    </MemberLayout>
  );
}
