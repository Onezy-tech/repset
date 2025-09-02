'use client';

import { motion } from 'framer-motion';
import { useParams } from 'next/navigation';
import SubscriptionCard from '@/components/member/SubscriptionCard';
import TodayGlance from '@/components/member/TodayGlance';
import ProgressSection from '@/components/member/ProgressSection';
import QuickActions from '@/components/member/QuickActions';
import { ClassesSchedule } from '@/components/member/ClassesSchedule';
import PaymentHistory from '@/components/member/PaymentHistory';
import SupportCenter from '@/components/member/SupportCenter';

interface MemberDashboardPageProps {
  params: { gymId: string };
}

export default function MemberDashboardPage({ params }: MemberDashboardPageProps) {
  const { gymId } = params;

  // Dummy data for the UI
  const memberProfile = {
    id: 'member-1',
    userId: 'user-1',
    name: 'John Doe',
    firstName: 'John',
    lastName: 'Doe',
    email: 'john.doe@example.com',
    phone: '+1 555-123-4567',
    avatar: '/default-avatar.png',
    joinedAt: '2024-01-15',
    gym: {
      id: gymId || '',
      name: 'PowerFit Downtown',
      slug: 'powerfit-downtown'
    }
  };

  const subscriptions = [
    {
      id: '1',
      gymId: gymId,
      planId: 'premium',
      status: 'ACTIVE' as const,
      startDate: '2024-01-15',
      currentPeriodEnd: '2024-12-15',
      nextBillingAt: '2024-12-15',
      plan: {
        name: 'Premium Membership',
        price: 89.99,
        currency: 'USD',
        durationDays: 365,
        features: [
          'Unlimited gym access',
          'Personal trainer sessions (2/month)',
          'Premium locker access',
          'Mobile app premium features',
          'All group classes included',
          'Nutrition consultation',
          'Guest pass privileges',
          'Free fitness assessment'
        ]
      },
      gym: {
        name: 'PowerFit Downtown',
        slug: 'powerfit-downtown'
      }
    }
  ];

  const activeSubscription = subscriptions[0];

  const todayData = {
    workoutDone: false,
    planProgress: 65,
    calories: 420,
    water: 1.8,
    nextClass: {
      name: 'HIIT Training',
      time: '6:00 PM - 7:00 PM',
      trainer: 'Sarah Johnson'
    },
    streak: 5
  };

  const progressData = {
    measurements: {
      weight: { current: 73.0, previous: 75.0, unit: 'kg' },
      bodyFat: { current: 16.2, previous: 18.2, unit: '%' },
      muscle: { current: 68.5, previous: 66.5, unit: 'kg' },
      height: { current: 175, previous: 175, unit: 'cm' }
    },
    workouts: {
      thisWeek: 4,
      lastWeek: 3,
      total: 89
    },
    goals: [
      {
        id: '1',
        name: 'Weight Loss Goal',
        target: 70,
        current: 73,
        unit: 'kg',
        deadline: '2024-12-31',
        type: 'weight' as const
      },
      {
        id: '2',
        name: 'Bench Press Goal',
        target: 100,
        current: 85,
        unit: 'kg',
        deadline: '2024-10-31',
        type: 'strength' as const
      }
    ],
    achievements: [
      {
        id: '1',
        title: '30-Day Streak',
        description: 'Completed last week',
        date: '2024-08-25',
        icon: 'ri-fire-line'
      },
      {
        id: '2',
        title: 'Weight Goal',
        description: 'Target achieved',
        date: '2024-08-20',
        icon: 'ri-trophy-line'
      },
      {
        id: '3',
        title: 'First Class',
        description: 'Yoga Beginner',
        date: '2024-08-15',
        icon: 'ri-star-line'
      }
    ]
  };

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

  const handleGymSwitch = (subscription: any) => {
    console.log('Switching to gym:', subscription.gym.slug);
  };

  // Modal handlers for ProgressSection
  const handleAddMeasurement = () => {
    console.log('Opening add measurement modal');
  };

  const handleAddWorkout = () => {
    console.log('Opening add workout modal');
  };

  const handleAddDiet = () => {
    console.log('Opening add diet modal');
  };

  // Remove TRPC calls and use dummy data directly
  // This matches the exact data structure expected by components

  return (
    <div className="min-h-screen bg-black">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6"
      >
        {/* Main Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6">
          {/* Left Column - Primary Content */}
          <div className="lg:col-span-9 space-y-6">
            {/* Subscription Card */}
            <motion.div variants={itemVariants}>
              <SubscriptionCard 
                subscription={activeSubscription}
                isLoading={false}
              />
            </motion.div>

            {/* Today at a Glance */}
            <motion.div variants={itemVariants}>
              <TodayGlance 
                data={todayData}
                isLoading={false}
              />
            </motion.div>

            {/* Progress Section */}
            <motion.div variants={itemVariants}>
              <ProgressSection
                data={progressData}
                isLoading={false}
                onAddMeasurement={handleAddMeasurement}
                onAddWorkout={handleAddWorkout}
                onAddDiet={handleAddDiet}
              />
            </motion.div>

            {/* Classes & Schedule */}
            <motion.div variants={itemVariants}>
              <ClassesSchedule isLoading={false} />
            </motion.div>

            {/* Payment History */}
            <motion.div variants={itemVariants}>
              <PaymentHistory isLoading={false} />
            </motion.div>
          </div>

          {/* Right Column - Secondary Content */}
          <div className="lg:col-span-3 space-y-6">
            {/* Quick Actions - Simplified temporarily */}
            <motion.div variants={itemVariants}>
              <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
                <h3 className="text-white font-bold text-lg mb-4">Quick Actions</h3>
                <p className="text-gray-400">Component temporarily simplified</p>
              </div>
            </motion.div>

            {/* Support Section - Coming Soon */}
            <motion.div variants={itemVariants}>
              <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
                <div className="text-center py-8">
                  <i className="ri-customer-service-line text-gray-600 text-4xl mb-4"></i>
                  <h3 className="text-lg font-semibold text-gray-400 mb-2">Support</h3>
                  <p className="text-gray-500">Coming soon...</p>
                </div>
              </div>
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

            {/* Support Center */}
            <motion.div variants={itemVariants}>
              <SupportCenter isLoading={false} />
            </motion.div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
