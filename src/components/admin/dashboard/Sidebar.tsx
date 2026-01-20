'use client';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isMobile: boolean;
}

export default function Sidebar({ isOpen, onClose, isMobile }: SidebarProps) {
  const pathname = usePathname();

  const menuItems = [
    {
      title: 'Dashboard',
      icon: 'ri-dashboard-line',
      href: '/admin/dashboard',
      active: pathname?.includes('/dashboard') || false
    },
    {
      title: 'Members',
      icon: 'ri-group-line',
      href: '/admin/members',
      active: pathname?.includes('/members') || false
    },
    {
      title: 'Staff',
      icon: 'ri-user-star-line',
      href: '/admin/staff',
      active: pathname?.includes('/staff') || false
    },
    {
      title: 'Plans',
      icon: 'ri-vip-crown-line',
      href: '/admin/plans',
      active: pathname?.includes('/plans') || false
    },
    {
      title: 'Classes',
      icon: 'ri-calendar-event-line',
      href: '/admin/classes',
      active: pathname?.includes('/classes') || false
    },
    {
      title: 'Equipment',
      icon: 'ri-tools-line',
      href: '/admin/equipment',
      active: pathname?.includes('/equipment') || false
    },
    {
      title: 'Activity',
      icon: 'ri-pulse-line',
      href: '/admin/activity',
      active: pathname?.includes('/activity') || false
    },
    {
      title: 'Reports',
      icon: 'ri-file-chart-line',
      href: '/admin/reports',
      active: pathname?.includes('/reports') || false
    },
    {
      title: 'Settings',
      icon: 'ri-settings-3-line',
      href: '/admin/settings',
      active: pathname?.includes('/settings') || false
    }
  ];

  return (
    <>
      <motion.div
        initial={false}
        animate={{
          x: isOpen || !isMobile ? 0 : -288,
        }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className={`fixed left-0 top-0 h-full w-72 bg-gradient-to-b from-gray-900 to-gray-800 border-r border-gray-800/50 z-50 ${isMobile ? 'lg:translate-x-0' : ''
          }`}
      >
        {/* Logo */}
        <div className="p-6 border-b border-gray-800/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-red-500 to-red-600 rounded-lg flex items-center justify-center">
              <i className="ri-dumbbell-line text-white text-xl"></i>
            </div>
            <div>
              <h2 className="text-white font-bold text-lg">RepSet</h2>
              <p className="text-gray-400 text-sm">Admin Panel</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-2">
          {menuItems.map((item, index) => (
            <motion.div
              key={item.href}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Link
                href={item.href}
                onClick={() => isMobile && onClose()}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group ${item.active
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                  }`}
              >
                <i className={`${item.icon} text-xl`}></i>
                <span className="font-medium">{item.title}</span>
                {item.active && (
                  <motion.div
                    layoutId="activeIndicator"
                    className="ml-auto w-2 h-2 bg-red-500 rounded-full"
                  />
                )}
              </Link>
            </motion.div>
          ))}
        </nav>

        {/* User Profile */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-800/50">
          <div className="flex items-center gap-3 p-3 bg-gray-800/30 rounded-lg">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-sm">AT</span>
            </div>
            <div className="flex-1">
              <p className="text-white font-medium text-sm">Alex Thompson</p>
              <p className="text-gray-400 text-xs">Super Admin</p>
            </div>
            <button className="text-gray-400 hover:text-white transition-colors">
              <i className="ri-more-2-line"></i>
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}