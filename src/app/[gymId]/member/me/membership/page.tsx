
'use client';

import MemberLayout from '@/components/member/MemberLayout';
import BillingHistory from '@/components/member/subscription/BillingHistory';
import CurrentPlan from '@/components/member/subscription/CurrentPlan';
import PaymentMethods from '@/components/member/subscription/PaymentMethods';
import PlanComparison from '@/components/member/subscription/PlanComparison';
import ReferralProgram from '@/components/member/subscription/ReferralProgram';
import SubscriptionHeader from '@/components/member/subscription/SubscriptionHeader';
import UsageStats from '@/components/member/subscription/UsageStats';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';

export default function SubscriptionPage() {
  const searchParams = useSearchParams();
  const billingRef = useRef<HTMLDivElement>(null);
  
  const action = searchParams.get('action');
  const section = searchParams.get('section');

  useEffect(() => {
    // Handle different actions from subscription card navigation
    if (action === 'renew') {
      // Show renewal flow - could be implemented as a modal or redirect to payment
      // For now, we'll focus on the plan comparison section
      const planSection = document.getElementById('plan-comparison');
      if (planSection) {
        planSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else if (action === 'reactivate') {
      // Show reactivation flow - similar to renewal
      const currentPlanSection = document.getElementById('current-plan');
      if (currentPlanSection) {
        currentPlanSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else if (action === 'restart') {
      // Show new membership signup flow - redirect to plan selection
      const planSection = document.getElementById('plan-comparison');
      if (planSection) {
        planSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    // Handle section navigation
    if (section === 'billing' && billingRef.current) {
      // Scroll to billing history section
      billingRef.current.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'start' 
      });
    }
  }, [action, section]);
  return (
    <MemberLayout>
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-gray-950">
        <div className="space-y-8 p-6">
          <SubscriptionHeader />
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div id="current-plan">
                <CurrentPlan />
              </div>
              <div ref={billingRef} id="billing-history">
                <BillingHistory />
              </div>
              <div id="plan-comparison">
                <PlanComparison />
              </div>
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
