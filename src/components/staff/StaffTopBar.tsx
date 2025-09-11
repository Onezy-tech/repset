
'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';

interface StaffTopBarProps {
  onMenuClick: () => void;
  isMobile: boolean;
}

export default function StaffTopBar({ onMenuClick, isMobile }: StaffTopBarProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const notifications = [
    { id: 1, type: 'info', message: 'Yoga class starts in 30 minutes', time: '2 min ago' },
    { id: 2, type: 'success', message: 'Sarah Johnson checked in', time: '5 min ago' },
    { id: 3, type: 'warning', message: 'Equipment maintenance scheduled', time: '15 min ago' },
  ];

  return (
    <header className="bg-gray-900/50 backdrop-blur-xl border-b border-gray-800/50 px-4 sm:px-6 lg:px-8 py-4">
      <div className="flex items-center justify-between">
        {/* Left Side - Mobile Menu & Date */}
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

          {/* Date Display */}
          <div className="text-gray-400 text-sm">
            <span>Today: </span>
            <span className="text-white font-medium" suppressHydrationWarning={true}>
              {new Date().toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </span>
          </div>
        </div>

        {/* Right Side - Actions & Profile */}
        <div className="flex items-center gap-3">
          {/* Quick Scan */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200"
            title="Scan Member QR"
          >
            <i className="ri-qr-scan-line text-xl"></i>
          </motion.button>

          {/* Notifications */}
          <div className="relative">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200"
            >
              <i className="ri-notification-3-line text-xl"></i>
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-blue-500 text-white text-xs rounded-full flex items-center justify-center">
                3
              </span>
            </motion.button>

            {/* Notifications Dropdown */}
            {showNotifications && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className="absolute right-0 top-12 w-80 bg-gray-900/95 backdrop-blur-xl border border-gray-800/50 rounded-xl shadow-xl z-50"
              >
                <div className="p-4">
                  <h3 className="text-white font-bold mb-3">Notifications</h3>
                  <div className="space-y-3">
                    {notifications.map((notification) => (
                      <div key={notification.id} className="flex items-start gap-3 p-3 bg-gray-800/30 rounded-lg hover:bg-gray-800/50 transition-colors duration-200">
                        <div className={`w-2 h-2 rounded-full mt-2 ${
                          notification.type === 'success' ? 'bg-green-500' :
                          notification.type === 'warning' ? 'bg-yellow-500' : 'bg-blue-500'
                        }`}></div>
                        <div className="flex-1">
                          <p className="text-gray-300 text-sm">{notification.message}</p>
                          <p className="text-gray-500 text-xs mt-1">{notification.time}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button className="w-full mt-3 py-2 text-blue-400 hover:text-blue-300 text-sm font-medium transition-colors duration-200">
                    View All Notifications
                  </button>
                </div>
              </motion.div>
            )}
          </div>

          {/* Emergency Button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="w-10 h-10 flex items-center justify-center text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 rounded-lg transition-all duration-200"
            title="Emergency Alert"
          >
            <i className="ri-alarm-warning-line text-xl"></i>
          </motion.button>

          {/* Profile */}
          <div className="relative">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowProfile(!showProfile)}
              className="flex items-center gap-2 sm:gap-3 p-1 sm:p-2 bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200"
            >
              <img
                src="https://readdy.ai/api/search-image?query=Professional%20fitness%20trainer%20portrait%2C%20confident%20gym%20staff%20member%2C%20athletic%20personal%20trainer%20in%20gym%20uniform%20with%20professional%20background&width=100&height=100&seq=staff-profile-top&orientation=squarish"
                alt="Staff Profile"
                className="w-8 sm:w-10 h-8 sm:h-10 rounded-lg object-cover"
              />
              <div className="text-left hidden sm:block">
                <div className="text-white text-sm font-medium">John Doe</div>
                <div className="text-gray-400 text-xs">Personal Trainer</div>
              </div>
              <i className="ri-arrow-down-s-line text-gray-400 hidden sm:block"></i>
            </motion.button>

            {/* Profile Dropdown */}
            {showProfile && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className="absolute right-0 top-12 w-48 bg-gray-900/95 backdrop-blur-xl border border-gray-800/50 rounded-xl shadow-xl z-50"
              >
                <div className="p-2">
                  <button className="w-full flex items-center gap-3 px-3 py-2 text-gray-400 hover:text-white hover:bg-gray-800/50 rounded-lg transition-all duration-200">
                    <i className="ri-user-line"></i>
                    <span>Profile</span>
                  </button>
                  <button className="w-full flex items-center gap-3 px-3 py-2 text-gray-400 hover:text-white hover:bg-gray-800/50 rounded-lg transition-all duration-200">
                    <i className="ri-calendar-line"></i>
                    <span>My Schedule</span>
                  </button>
                  <button className="w-full flex items-center gap-3 px-3 py-2 text-gray-400 hover:text-white hover:bg-gray-800/50 rounded-lg transition-all duration-200">
                    <i className="ri-time-line"></i>
                    <span>Time Off</span>
                  </button>
                  <hr className="my-2 border-gray-800" />
                  <button className="w-full flex items-center gap-3 px-3 py-2 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-lg transition-all duration-200">
                    <i className="ri-logout-box-line"></i>
                    <span>Sign Out</span>
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
