'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';

interface MemberSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const memberProfile = {
  firstName: 'Alex',
  lastName: 'Johnson',
  email: 'alex.johnson@email.com',
  avatar: 'https://readdy.ai/api/search-image?query=professional%20fitness%20enthusiast%20person%20headshot%20portrait%20modern%20gym%20athlete%20with%20confident%20expression%20clean%20minimal%20background&width=400&height=400&seq=member-avatar-001&orientation=squarish',
  membershipStatus: 'Premium',
  gym: 'Elite Fitness Center'
};

const todayStats = {
  workoutTime: 45,
  caloriesBurned: 320,
  checkIns: 1
};

const motivationalQuotes = [
  "Your only competition is who you were yesterday.",
  "Success starts with self-discipline.",
  "The pain you feel today will be the strength you feel tomorrow.",
  "Don't limit your challenges, challenge your limits.",
  "Fitness is not about being better than someone else. It's about being better than you used to be."
];

export default function MemberSidebar({ isOpen, onClose }: MemberSidebarProps) {
  const [randomQuote] = useState(() => 
    motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)]
  );

  const navigationSections = [
    {
      title: 'Overview',
      items: [
        { name: 'Dashboard', icon: 'ri-dashboard-line', href: '/gym/member/dashboard', active: true },
        { name: 'Subscription', icon: 'ri-vip-crown-line', href: '/gym/member/subscription' },
        { name: 'Progress', icon: 'ri-line-chart-line', href: '/gym/member/progress' }
      ]
    },
    {
      title: 'Fitness',
      items: [
        { name: 'Workouts', icon: 'ri-dumbbell-line', href: '/gym/member/workouts' },
        { name: 'Diet Plans', icon: 'ri-restaurant-line', href: '/gym/member/diet' },
        { name: 'Measurements', icon: 'ri-ruler-line', href: '/gym/member/measurements' },
        { name: 'Classes', icon: 'ri-group-line', href: '/gym/member/classes' }
      ]
    },
    {
      title: 'Account',
      items: [
        { name: 'Payments', icon: 'ri-credit-card-line', href: '/gym/member/payments' },
        { name: 'Profile', icon: 'ri-user-line', href: '/gym/member/profile' },
        { name: 'Support', icon: 'ri-customer-service-line', href: '/gym/member/support' }
      ]
    }
  ];

  const sidebarVariants = {
    open: { x: 0 },
    closed: { x: '-100%' }
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:w-64 lg:bg-gray-900/95 lg:backdrop-blur-xl lg:border-r lg:border-gray-800">
        <SidebarContent />
      </div>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial="closed"
            animate="open"
            exit="closed"
            variants={sidebarVariants}
            transition={{ type: 'tween', duration: 0.3 }}
            className="fixed inset-y-0 left-0 z-50 w-64 bg-gray-900/95 backdrop-blur-xl border-r border-gray-800 lg:hidden"
          >
            <SidebarContent onClose={onClose} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );

  function SidebarContent({ onClose }: { onClose?: () => void }) {
    return (
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-800">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-['Pacifico'] font-bold text-sm">R</span>
            </div>
            <div>
              <div className="text-white font-bold text-lg font-['Pacifico']">Repset</div>
              <div className="text-red-400 text-xs font-medium uppercase tracking-wide">Member Portal</div>
            </div>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="lg:hidden p-2 hover:bg-gray-800 rounded-lg transition-colors"
            >
              <i className="ri-close-line text-gray-400 w-5 h-5 flex items-center justify-center"></i>
            </button>
          )}
        </div>

        {/* Member Info Card */}
        <div className="p-6 border-b border-gray-800">
          <div className="flex items-center space-x-3 mb-4">
            <div className="relative">
              <Image
                src={memberProfile.avatar}
                alt={`${memberProfile.firstName} ${memberProfile.lastName}`}
                width={48}
                height={48}
                className="rounded-full object-cover ring-2 ring-red-600/20"
              />
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-gray-900"></div>
            </div>
            <div className="flex-1">
              <div className="text-white font-semibold text-sm">
                {memberProfile.firstName} {memberProfile.lastName}
              </div>
              <div className="text-gray-400 text-xs">{memberProfile.email}</div>
            </div>
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className={`px-2 py-1 rounded-full text-xs font-medium bg-red-600/20 text-red-400`}>
                {memberProfile.membershipStatus}
              </div>
            </div>
            <div className="text-gray-400 text-xs">{memberProfile.gym}</div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-6">
          <div className="space-y-6">
            {navigationSections.map((section) => (
              <div key={section.title}>
                <h3 className="text-gray-400 text-xs font-semibold uppercase tracking-wide mb-3">
                  {section.title}
                </h3>
                <div className="space-y-1">
                  {section.items.map((item) => (
                    <Link
                      key={item.name}
                      href={item.href}
                      className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors group ${
                        item.active
                          ? 'bg-red-600/20 text-red-400 border border-red-600/30'
                          : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                      }`}
                      onClick={onClose}
                    >
                      <i className={`${item.icon} w-5 h-5 flex items-center justify-center`}></i>
                      <span className="text-sm font-medium">{item.name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </nav>

        {/* Today's Stats */}
        <div className="p-6 border-t border-gray-800">
          <h3 className="text-white font-semibold text-sm mb-3">Today's Stats</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <i className="ri-time-line text-blue-400 w-4 h-4 flex items-center justify-center"></i>
                <span className="text-gray-400 text-xs">Workout Time</span>
              </div>
              <span className="text-white text-sm font-medium">{todayStats.workoutTime}m</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <i className="ri-fire-line text-orange-400 w-4 h-4 flex items-center justify-center"></i>
                <span className="text-gray-400 text-xs">Calories</span>
              </div>
              <span className="text-white text-sm font-medium">{todayStats.caloriesBurned}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <i className="ri-checkbox-circle-line text-green-400 w-4 h-4 flex items-center justify-center"></i>
                <span className="text-gray-400 text-xs">Check-ins</span>
              </div>
              <span className="text-white text-sm font-medium">{todayStats.checkIns}</span>
            </div>
          </div>
        </div>

        {/* Motivational Quote */}
        <div className="p-6 border-t border-gray-800">
          <div className="bg-gradient-to-r from-red-600/10 to-red-800/10 border border-red-600/20 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <i className="ri-double-quotes-l text-red-400 w-5 h-5 flex items-center justify-center mt-1"></i>
              <div className="flex-1">
                <p className="text-gray-300 text-xs leading-relaxed italic">
                  {randomQuote}
                </p>
                <div className="text-red-400 text-xs font-medium mt-2">Daily Motivation</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
}