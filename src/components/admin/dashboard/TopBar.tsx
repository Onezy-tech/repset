'use client';
import { motion } from 'framer-motion';

interface TopBarProps {
  onMenuClick: () => void;
  isMobile: boolean;
}

export default function TopBar({ onMenuClick, isMobile }: TopBarProps) {
  return (
    <div className="bg-gray-900/50 backdrop-blur-xl border-b border-gray-800/50 px-4 sm:px-6 lg:px-8 py-4">
      <div className="flex items-center justify-between">
        {/* Left Side */}
        <div className="flex items-center gap-4">
          {isMobile && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onMenuClick}
              className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200"
            >
              <i className="ri-menu-line text-xl"></i>
            </motion.button>
          )}
          
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-green-600 rounded-lg flex items-center justify-center">
              <i className="ri-building-line text-white text-sm"></i>
            </div>
            <div>
              <p className="text-white font-medium text-sm">Downtown Fitness Center</p>
              <p className="text-gray-400 text-xs">Active • 247 members online</p>
            </div>
          </div>
        </div>

        {/* Right Side */}
        <div className="flex items-center gap-3">
          {/* Search */}
          <div className="hidden md:flex items-center gap-2 bg-gray-800/50 rounded-lg px-3 py-2 border border-gray-700">
            <i className="ri-search-line text-gray-400"></i>
            <input
              type="text"
              placeholder="Search members, staff..."
              className="bg-transparent text-white placeholder-gray-400 text-sm outline-none w-48"
            />
          </div>

          {/* Notifications */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="relative w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200"
          >
            <i className="ri-notification-3-line text-xl"></i>
            <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center">
              <span className="text-white text-xs font-bold">3</span>
            </div>
          </motion.button>

          {/* Quick Actions */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200"
          >
            <i className="ri-add-line text-xl"></i>
          </motion.button>

          {/* Profile */}
          <div className="flex items-center gap-2 bg-gray-800/50 rounded-lg px-3 py-2 border border-gray-700">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-xs">AT</span>
            </div>
            <div className="hidden sm:block">
              <p className="text-white font-medium text-sm">Alex Thompson</p>
              <p className="text-gray-400 text-xs">Super Admin</p>
            </div>
            <i className="ri-arrow-down-s-line text-gray-400"></i>
          </div>
        </div>
      </div>
    </div>
  );
}