
'use client';

import MemberLayout from '@/components/member/MemberLayout';
import ProgressSection from '@/components/member/ProgressSection';
import QuickActions from '@/components/member/QuickActions';
import SubscriptionCard from '@/components/member/subscription/dashboard-card/SubscriptionCard';
import SupportSection from '@/components/member/SupportSection';
import TodayGlance from '@/components/member/TodayGlance';
import { motion } from 'framer-motion';
import { useParams } from 'next/navigation';

export default function MemberDashboardPage() {
  const params = useParams();
  const gymId = params.gymId as string;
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
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6 sm:space-y-8"
      >

        {/* Main Dashboard Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8">
          {/* Left Column - Primary Content */}
          <div className="xl:col-span-8 space-y-6 sm:space-y-8">
            {/* Subscription Card - Requirements 1.1, 7.1 */}
            <motion.div variants={itemVariants}>
              <SubscriptionCard gymId={gymId} />
            </motion.div>

            {/* Today at a Glance */}
            <motion.div variants={itemVariants}>
              <TodayGlance />
            </motion.div>

            {/* Progress Section */}
            <motion.div variants={itemVariants}>
              <ProgressSection/>
            </motion.div>

            {/* Payments Section */}
            <motion.div variants={itemVariants}>
              <SupportSection />
            </motion.div>
          </div>

          {/* Right Column - Secondary Content */}
          <div className="xl:col-span-4 space-y-6 sm:space-y-8">
            {/* Quick Actions */}
            <motion.div variants={itemVariants}>
              <QuickActions />
            </motion.div>
          </div>
        </div>
      </motion.div>
    </MemberLayout>
  );
}
