
'use client';

import MemberLayout from '@/components/member/MemberLayout';
import CurrentPlan from '@/components/member/subscription/CurrentPlan';
import PlanComparison from '@/components/member/subscription/PlanComparison';
import SubscriptionHeader from '@/components/member/subscription/SubscriptionHeader';
import { useSubscription } from '@/hooks/useSubscription';
import { motion } from 'framer-motion';
import { useParams, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';

export default function SubscriptionPage() {
  const params = useParams();
  const gymId = params.gymId as string;
  const searchParams = useSearchParams();
  const billingRef = useRef<HTMLDivElement>(null);
  
  const action = searchParams.get('action');
  const section = searchParams.get('section');

  // Get subscription data using tRPC
  const {
    subscription,
    isLoading,
    error,
    refetch,
    subscriptionProgress,
    subscriptionActions
  } = useSubscription(gymId);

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

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5 }
    }
  };

  return (
    <MemberLayout>
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-gray-950">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-8 p-6"
        >
          <motion.div variants={itemVariants}>
            <SubscriptionHeader 
              subscription={subscription}
              isLoading={isLoading}
              error={error}
              subscriptionProgress={subscriptionProgress}
            />
          </motion.div>
          
          <div className="lg:col-span-2 space-y-6">
            <motion.div variants={itemVariants} id="current-plan">
              <CurrentPlan 
                subscription={subscription}
                isLoading={isLoading}
                error={error}
                subscriptionProgress={subscriptionProgress}
                subscriptionActions={subscriptionActions}
                onRefetch={refetch}
                gymId={gymId}
              />
            </motion.div>
            
            <motion.div variants={itemVariants} id="plan-comparison">
              <PlanComparison 
                currentSubscription={subscription}
                isLoading={isLoading}
                gymId={gymId}
              />
            </motion.div>
          </div>
        </motion.div>
      </div>
    </MemberLayout>
  );
}
