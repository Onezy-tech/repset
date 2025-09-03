
'use client';

import { motion } from 'framer-motion';
import MemberLayout from '../../../../../components/member/MemberLayout';
import MemberHeader from '../../../../../components/member/MemberHeader';
import SubscriptionCard from '../../../../../components/member/SubscriptionCard';
import TodayGlance from '../../../../../components/member/TodayGlance';
import ProgressSection from '../../../../../components/member/ProgressSection';
import  ClassesSchedule  from '../../../../../components/member/ClassesSchedule';
import PaymentsSection from '../../../../../components/member/PaymentsSection';
import SupportSection from '../../../../../components/member/SupportSection';
import QuickActions from '../../../../../components/member/QuickActions';

export default function MemberDashboardPage() {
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
            {/* Subscription Card */}
            <motion.div variants={itemVariants}>
              <SubscriptionCard subscription={null} />
            </motion.div>

            {/* Today at a Glance */}
            <motion.div variants={itemVariants}>
              <TodayGlance />
            </motion.div>

            {/* Progress Section */}
            <motion.div variants={itemVariants}>
              <ProgressSection/>
            </motion.div>

            {/* Classes & Schedule */}
            <motion.div variants={itemVariants}>
              <ClassesSchedule />
            </motion.div>

            {/* Payments Section */}
            <motion.div variants={itemVariants}>
              <PaymentsSection />
            </motion.div>
          </div>

          {/* Right Column - Secondary Content */}
          <div className="xl:col-span-4 space-y-6 sm:space-y-8">
            {/* Quick Actions */}
            <motion.div variants={itemVariants}>
              <QuickActions />
            </motion.div>

            {/* Support Section */}
            <motion.div variants={itemVariants}>
              <SupportSection />
            </motion.div>

            {/* Member Stats Card */}
            <motion.div variants={itemVariants}>
              <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6">
                <h3 className="text-white font-bold text-lg mb-4">Member Stats</h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Member Since</span>
                    <span className="text-white font-medium">Jan 2024</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Total Workouts</span>
                    <span className="text-white font-medium">89</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Classes Attended</span>
                    <span className="text-white font-medium">34</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Current Streak</span>
                    <span className="text-red-400 font-bold">12 days</span>
                  </div>
                  <div className="pt-3 border-t border-gray-800">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400">Favorite Class</span>
                      <span className="text-white font-medium">HIIT Training</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Achievements Card */}
            <motion.div variants={itemVariants}>
              <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6">
                <h3 className="text-white font-bold text-lg mb-4">Recent Achievements</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-yellow-500/10 to-yellow-600/10 border border-yellow-500/20 rounded-lg">
                    <div className="w-8 h-8 bg-yellow-500/20 rounded-full flex items-center justify-center">
                      <i className="ri-trophy-line text-yellow-500 text-sm"></i>
                    </div>
                    <div className="flex-1">
                      <div className="text-white font-medium text-sm">30-Day Streak</div>
                      <div className="text-gray-400 text-xs">Completed last week</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-purple-500/10 to-purple-600/10 border border-purple-500/20 rounded-lg">
                    <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center">
                      <i className="ri-medal-line text-purple-500 text-sm"></i>
                    </div>
                    <div className="flex-1">
                      <div className="text-white font-medium text-sm">Weight Goal</div>
                      <div className="text-gray-400 text-xs">Target achieved</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-green-500/10 to-green-600/10 border border-green-500/20 rounded-lg">
                    <div className="w-8 h-8 bg-green-500/20 rounded-full flex items-center justify-center">
                      <i className="ri-star-line text-green-500 text-sm"></i>
                    </div>
                    <div className="flex-1">
                      <div className="text-white font-medium text-sm">First Class</div>
                      <div className="text-gray-400 text-xs">Yoga Beginner</div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </MemberLayout>
  );
}
