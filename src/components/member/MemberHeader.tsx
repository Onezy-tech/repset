
'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';

interface MemberProfile {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  avatar: string;
  joinedAt: string;
  gym: {
    id: string;
    name: string;
    slug: string;
  };
}

interface GymSubscription {
  id: string;
  gymId: string;
  planId: string;
  status: 'ACTIVE' | 'INACTIVE' | 'EXPIRED' | 'CANCELLED';
  startDate: string;
  currentPeriodEnd: string;
  nextBillingAt: string;
  plan: {
    name: string;
    price: number;
    currency: string;
    durationDays: number;
    features: string[];
  };
  gym: {
    name: string;
    slug: string;
  };
}

interface MemberHeaderProps {
  memberProfile: MemberProfile | null;
  subscriptions: GymSubscription[];
  activeSubscription: GymSubscription | null;
  onGymSwitch: (subscription: GymSubscription) => void;
}

export default function MemberHeader({ 
  memberProfile, 
  subscriptions, 
  activeSubscription, 
  onGymSwitch 
}: MemberHeaderProps) {
  const [showGymSwitcher, setShowGymSwitcher] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  if (!memberProfile) return null;

  return (
    <header className="bg-gray-900/50 backdrop-blur-sm border-b border-gray-800">
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Left Side - Greeting & Gym */}
          <div className="flex items-center space-x-6">
            {/* Member Avatar & Greeting */}
            <div className="flex items-center space-x-4">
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
              <div>
                <h1 className="text-xl font-semibold text-white">
                  {getGreeting()}, {memberProfile.firstName}!
                </h1>
                <p className="text-sm text-gray-400">
                  Welcome back to your fitness journey
                </p>
              </div>
            </div>

            {/* Gym Switcher */}
            {subscriptions.length > 1 && (
              <div className="relative">
                <button
                  onClick={() => setShowGymSwitcher(!showGymSwitcher)}
                  className="flex items-center space-x-2 px-3 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <i className="ri-building-line text-red-400 w-4 h-4 flex items-center justify-center"></i>
                  <span className="text-sm font-medium">
                    {activeSubscription?.gym.name}
                  </span>
                  <i className="ri-arrow-down-s-line text-gray-400 w-4 h-4 flex items-center justify-center"></i>
                </button>

                <AnimatePresence>
                  {showGymSwitcher && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute top-full left-0 mt-2 w-64 bg-gray-800 rounded-lg shadow-xl border border-gray-700 z-50"
                    >
                      <div className="p-2">
                        {subscriptions.map((subscription) => (
                          <button
                            key={subscription.id}
                            onClick={() => {
                              onGymSwitch(subscription);
                              setShowGymSwitcher(false);
                            }}
                            className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                              activeSubscription?.id === subscription.id
                                ? 'bg-red-600/20 text-red-400'
                                : 'hover:bg-gray-700 text-gray-300'
                            }`}
                          >
                            <i className="ri-building-line w-4 h-4 flex items-center justify-center"></i>
                            <div className="flex-1 text-left">
                              <div className="font-medium text-sm">
                                {subscription.gym.name}
                              </div>
                              <div className="text-xs text-gray-400">
                                {subscription.plan.name}
                              </div>
                            </div>
                            {activeSubscription?.id === subscription.id && (
                              <i className="ri-check-line text-red-400 w-4 h-4 flex items-center justify-center"></i>
                            )}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Right Side - Quick Actions & Profile */}
          <div className="flex items-center space-x-4">
            {/* Notifications */}
            <button className="relative p-2 hover:bg-gray-800 rounded-lg transition-colors">
              <i className="ri-notification-line text-gray-400 w-5 h-5 flex items-center justify-center"></i>
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 text-white text-xs rounded-full flex items-center justify-center">
                3
              </span>
            </button>

            {/* Messages */}
            <button className="relative p-2 hover:bg-gray-800 rounded-lg transition-colors">
              <i className="ri-message-line text-gray-400 w-5 h-5 flex items-center justify-center"></i>
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-blue-600 text-white text-xs rounded-full flex items-center justify-center">
                1
              </span>
            </button>

            {/* Profile Menu */}
            <div className="relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center space-x-2 px-3 py-2 hover:bg-gray-800 rounded-lg transition-colors"
              >
                <Image
                  src={memberProfile.avatar}
                  alt="Profile"
                  width={32}
                  height={32}
                  className="rounded-full object-cover"
                />
                <i className="ri-arrow-down-s-line text-gray-400 w-4 h-4 flex items-center justify-center"></i>
              </button>

              <AnimatePresence>
                {showProfileMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-full right-0 mt-2 w-56 bg-gray-800 rounded-lg shadow-xl border border-gray-700 z-50"
                  >
                    <div className="p-2">
                      <div className="px-3 py-2 border-b border-gray-700">
                        <div className="font-medium text-sm text-white">
                          {memberProfile.firstName} {memberProfile.lastName}
                        </div>
                        <div className="text-xs text-gray-400">
                          {memberProfile.email}
                        </div>
                      </div>

                      <div className="py-2 space-y-1">
                        <button className="w-full flex items-center space-x-3 px-3 py-2 hover:bg-gray-700 rounded-lg transition-colors text-left">
                          <i className="ri-user-line text-gray-400 w-4 h-4 flex items-center justify-center"></i>
                          <span className="text-sm text-gray-300">My Profile</span>
                        </button>
                        <button className="w-full flex items-center space-x-3 px-3 py-2 hover:bg-gray-700 rounded-lg transition-colors text-left">
                          <i className="ri-settings-line text-gray-400 w-4 h-4 flex items-center justify-center"></i>
                          <span className="text-sm text-gray-300">Settings</span>
                        </button>
                        <button className="w-full flex items-center space-x-3 px-3 py-2 hover:bg-gray-700 rounded-lg transition-colors text-left">
                          <i className="ri-question-line text-gray-400 w-4 h-4 flex items-center justify-center"></i>
                          <span className="text-sm text-gray-300">Help & Support</span>
                        </button>
                        <div className="border-t border-gray-700 my-1"></div>
                        <button className="w-full flex items-center space-x-3 px-3 py-2 hover:bg-gray-700 rounded-lg transition-colors text-left text-red-400">
                          <i className="ri-logout-box-line w-4 h-4 flex items-center justify-center"></i>
                          <span className="text-sm">Sign Out</span>
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
