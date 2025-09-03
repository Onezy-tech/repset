'use client';

import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

interface MemberSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  gymId: string;
}

const navigation = [
  {
    name: 'Dashboard',
    href: '/member/me/dashboard',
    icon: 'ri-dashboard-line',
    current: false,
  },
  {
    name: 'Workouts',
    href: '/member/me/workouts',
    icon: 'ri-fitness-line',
    current: false,
  },
  {
    name: 'Classes',
    href: '/member/me/classes',
    icon: 'ri-calendar-event-line',
    current: false,
  },
  {
    name: 'Progress',
    href: '/member/me/progress',
    icon: 'ri-line-chart-line',
    current: false,
  },
  {
    name: 'Nutrition',
    href: '/member/me/nutrition',
    icon: 'ri-restaurant-line',
    current: false,
  },
  {
    name: 'Profile',
    href: '/member/me/profile',
    icon: 'ri-user-line',
    current: false,
  },
  {
    name: 'Support',
    href: '/member/me/support',
    icon: 'ri-customer-service-line',
    current: false,
  },
];

export default function MemberSidebar({ isOpen, onClose, gymId }: MemberSidebarProps) {
  const pathname = usePathname();

  const sidebarVariants = {
    open: {
      x: 0,
      transition: {
        type: 'spring' as const,
        stiffness: 300,
        damping: 30
      }
    },
    closed: {
      x: '-100%',
      transition: {
        type: 'spring' as const,
        stiffness: 300,
        damping: 30
      }
    }
  };

  const overlayVariants = {
    open: { opacity: 1 },
    closed: { opacity: 0 }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial="closed"
            animate="open"
            exit="closed"
            variants={overlayVariants}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
            onClick={onClose}
          />

          {/* Sidebar */}
          <motion.div
            initial="closed"
            animate="open"
            exit="closed"
            variants={sidebarVariants}
            className="fixed inset-y-0 left-0 z-50 w-64 bg-gray-900/95 backdrop-blur-xl border-r border-gray-800/50 lg:relative lg:z-auto lg:translate-x-0"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center">
                  <i className="ri-fitness-line text-white text-lg"></i>
                </div>
                <span className="text-white font-bold text-lg">RepSet</span>
              </div>
              <button
                onClick={onClose}
                className="lg:hidden text-gray-400 hover:text-white transition-colors"
              >
                <i className="ri-close-line text-xl"></i>
              </button>
            </div>

            {/* Navigation */}
            <nav className="px-6 pb-6">
              <div className="space-y-1">
                {navigation.map((item, index) => {
                  const href = `/${gymId}${item.href}`;
                  const isActive = pathname === href;
                  
                  return (
                    <motion.div
                      key={item.name}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <Link
                        href={href}
                        onClick={onClose}
                        className={`group flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 ${
                          isActive
                            ? 'bg-red-600/20 text-red-400 border border-red-600/30'
                            : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                        }`}
                      >
                        <i className={`${item.icon} text-lg ${isActive ? 'text-red-400' : 'text-gray-400 group-hover:text-white'}`}></i>
                        <span>{item.name}</span>
                        {isActive && (
                          <motion.div
                            layoutId="activeTab"
                            className="ml-auto w-2 h-2 bg-red-400 rounded-full"
                          />
                        )}
                      </Link>
                    </motion.div>
                  );
                })}
              </div>
            </nav>

            {/* Footer */}
            <div className="absolute bottom-0 left-0 right-0 p-6">
              <div className="bg-gray-800/50 rounded-lg p-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center">
                    <i className="ri-user-line text-white text-sm"></i>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      Member
                    </p>
                    <p className="text-xs text-gray-400 truncate">
                      Active Plan
                    </p>
                  </div>
                </div>
                <Link
                  href={`/${gymId}/member/me/profile`}
                  className="text-xs text-gray-400 hover:text-white transition-colors"
                >
                  View Profile →
                </Link>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
