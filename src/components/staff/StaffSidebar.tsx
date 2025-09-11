
'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface StaffSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isMobile: boolean;
}

export default function StaffSidebar({ isOpen, onClose, isMobile }: StaffSidebarProps) {
  const [activeSection, setActiveSection] = useState('dashboard');
  const pathname = usePathname();

  const menuSections = [
    {
      title: 'Main',
      items: [
        { id: 'dashboard', icon: 'ri-dashboard-3-line', label: 'Dashboard', href: '/staff/dashboard' },
        { id: 'schedule', icon: 'ri-calendar-event-line', label: 'My Schedule', href: '/staff/schedule' },
        { id: 'members', icon: 'ri-group-line', label: 'Members', href: '/staff/members' },
        { id: 'classes', icon: 'ri-play-circle-line', label: 'Classes', href: '/staff/classes' },
      ]
    },
    {
      title: 'Operations',
      items: [
        { id: 'attendance', icon: 'ri-user-check-line', label: 'Attendance', href: '/staff/attendance' },
        { id: 'profile', icon: 'ri-user-line', label: 'Profile', href: '/staff/profile' },
      ]
    }
  ];

  const menuItems = [
    {
      name: 'Salary',
      href: '/staff/salary',
      icon: 'ri-money-dollar-circle-line',
      current: pathname === '/staff/salary'
    }
  ];

  return (
    <>
      <motion.aside
        initial={isMobile ? { x: -288 } : { x: 0 }}
        animate={{ 
          x: isMobile ? (isOpen ? 0 : -288) : 0 
        }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className={`fixed top-0 left-0 h-full w-72 bg-gray-900/95 backdrop-blur-xl border-r border-gray-800/50 z-50 overflow-y-auto ${
          isMobile ? 'lg:hidden' : 'lg:block'
        }`}
      >
        <div className="p-6">
          {/* Logo */}
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="flex items-center gap-3 mb-8"
          >
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
              <i className="ri-user-star-line text-white text-xl"></i>
            </div>
            <div>
              <span className="text-2xl font-black text-white">Repset</span>
              <div className="text-xs text-blue-400 font-medium">STAFF PORTAL</div>
            </div>
          </motion.div>

          {/* Menu Sections */}
          <nav className="space-y-6">
            {menuSections.map((section, sectionIndex) => (
              <div key={sectionIndex}>
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 px-3">
                  {section.title}
                </h3>
                <ul className="space-y-1">
                  {section.items.map((item, itemIndex) => (
                    <motion.li
                      key={item.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: (sectionIndex * 0.1) + (itemIndex * 0.05) }}
                    >
                      <Link
                        href={item.href}
                        onClick={() => {
                          setActiveSection(item.id);
                          if (isMobile) onClose();
                        }}
                        className={`group flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 ${
                          activeSection === item.id
                            ? 'bg-blue-500/10 text-blue-400 border-l-2 border-blue-500'
                            : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                        }`}
                      >
                        <i className={`${item.icon} text-lg`}></i>
                        <span className="font-medium">{item.label}</span>
                        {activeSection === item.id && (
                          <motion.div
                            layoutId="staffActiveIndicator"
                            className="ml-auto w-2 h-2 bg-blue-500 rounded-full"
                          />
                        )}
                      </Link>
                    </motion.li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          {/* Quick Actions */}
          <div className="mt-8 pt-6 border-t border-gray-800">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 px-3">
              Quick Actions
            </h3>
            <div className="space-y-2">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full flex items-center gap-3 px-3 py-2 text-gray-400 hover:text-white hover:bg-gray-800/50 rounded-lg transition-all duration-200 whitespace-nowrap"
              >
                <i className="ri-user-check-line text-blue-400"></i>
                <span className="font-medium text-sm">Check In Member</span>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full flex items-center gap-3 px-3 py-2 text-gray-400 hover:text-white hover:bg-gray-800/50 rounded-lg transition-all duration-200 whitespace-nowrap"
              >
                <i className="ri-play-circle-line text-blue-400"></i>
                <span className="font-medium text-sm">Start Class</span>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full flex items-center gap-3 px-3 py-2 text-gray-400 hover:text-white hover:bg-gray-800/50 rounded-lg transition-all duration-200 whitespace-nowrap"
              >
                <i className="ri-alarm-warning-line text-blue-400"></i>
                <span className="font-medium text-sm">Emergency</span>
              </motion.button>
            </div>
          </div>

          {/* Staff Profile */}
          <div className="mt-8 pt-6 border-t border-gray-800">
            <div className="flex items-center gap-3 px-3 py-2 bg-gray-800/30 rounded-lg">
              <img
                src="https://readdy.ai/api/search-image?query=Professional%20fitness%20trainer%20portrait%2C%20confident%20gym%20staff%20member%2C%20athletic%20personal%20trainer%20in%20gym%20uniform%20with%20professional%20background&width=100&height=100&seq=staff-profile&orientation=squarish"
                alt="Staff Profile"
                className="w-10 h-10 rounded-lg object-cover"
              />
              <div>
                <div className="text-white text-sm font-medium">John Doe</div>
                <div className="text-gray-400 text-xs">Personal Trainer</div>
              </div>
            </div>
          </div>
        </div>
      </motion.aside>
    </>
  );
}
