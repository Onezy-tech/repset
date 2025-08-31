'use client';
import { motion } from 'framer-motion';

export default function ActivityFeed() {
  const activities = [
    {
      id: 1,
      type: 'member_join',
      icon: 'ri-user-add-line',
      title: 'New Member Registration',
      description: 'Sarah Johnson joined Downtown Gym',
      time: '2 minutes ago',
      color: 'green'
    },
    {
      id: 2,
      type: 'payment',
      icon: 'ri-money-dollar-circle-line',
      title: 'Payment Received',
      description: '$89.99 monthly subscription from Mike Chen',
      time: '15 minutes ago',
      color: 'blue'
    },
    {
      id: 3,
      type: 'class_booking',
      icon: 'ri-calendar-event-line',
      title: 'Class Booking',
      description: '5 new bookings for HIIT class tomorrow',
      time: '32 minutes ago',
      color: 'purple'
    },
    {
      id: 4,
      type: 'staff_action',
      icon: 'ri-user-star-line',
      title: 'Staff Check-in',
      description: 'Alex Thompson started shift at Uptown Gym',
      time: '1 hour ago',
      color: 'yellow'
    },
    {
      id: 5,
      type: 'maintenance',
      icon: 'ri-tools-line',
      title: 'Equipment Maintenance',
      description: 'Treadmill #3 scheduled for service',
      time: '2 hours ago',
      color: 'red'
    },
    {
      id: 6,
      type: 'milestone',
      icon: 'ri-trophy-line',
      title: 'Milestone Achieved',
      description: 'Downtown Gym reached 500 active members',
      time: '3 hours ago',
      color: 'gold'
    },
    {
      id: 7,
      type: 'notification',
      icon: 'ri-notification-3-line',
      title: 'Notification Sent',
      description: 'Weekly newsletter sent to 2,847 members',
      time: '4 hours ago',
      color: 'indigo'
    },
    {
      id: 8,
      type: 'subscription',
      icon: 'ri-vip-crown-line',
      title: 'Subscription Renewal',
      description: 'Premium plan renewed by Jessica Wang',
      time: '5 hours ago',
      color: 'pink'
    }
  ];

  const getColorClasses = (color: string) => {
    const colors = {
      green: 'bg-green-500/10 text-green-400 border-green-500/20',
      blue: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
      purple: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
      yellow: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
      red: 'bg-red-500/10 text-red-400 border-red-500/20',
      gold: 'bg-yellow-600/10 text-yellow-500 border-yellow-600/20',
      indigo: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
      pink: 'bg-pink-500/10 text-pink-400 border-pink-500/20'
    };
    return colors[color as keyof typeof colors] || colors.blue;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.6 }}
      className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6 h-full"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-xl font-bold text-white mb-1">Recent Activity</h3>
          <p className="text-gray-400 text-sm">Live updates from your gym network</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200"
        >
          <i className="ri-refresh-line text-sm"></i>
        </motion.button>
      </div>

      {/* Activity List */}
      <div className="space-y-4 max-h-96 overflow-y-auto scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600">
        {activities.map((activity, index) => (
          <motion.div
            key={activity.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: index * 0.05 }}
            whileHover={{ x: 4 }}
            className="group flex items-start gap-3 p-3 bg-gray-800/30 hover:bg-gray-800/50 rounded-lg transition-all duration-200 cursor-pointer"
          >
            {/* Icon */}
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center border ${getColorClasses(activity.color)} group-hover:scale-110 transition-transform duration-200 flex-shrink-0`}>
              <i className={`${activity.icon} text-sm`}></i>
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h4 className="text-white font-medium text-sm group-hover:text-red-400 transition-colors duration-200">
                    {activity.title}
                  </h4>
                  <p className="text-gray-400 text-xs mt-1 line-clamp-2">
                    {activity.description}
                  </p>
                </div>
                <span className="text-gray-500 text-xs whitespace-nowrap">
                  {activity.time}
                </span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* View All Button */}
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="w-full mt-4 py-3 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-all duration-200 text-sm font-medium border border-gray-800 hover:border-red-500/30"
      >
        View All Activity
        <i className="ri-arrow-right-line ml-2"></i>
      </motion.button>
    </motion.div>
  );
}