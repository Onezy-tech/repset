
'use client';

import { motion } from 'framer-motion';

const recentActivities = [
  {
    id: 1,
    type: 'checkin',
    user: 'Sarah Wilson',
    action: 'checked in',
    time: '2 min ago',
    status: 'active'
  },
  {
    id: 2,
    type: 'class',
    user: 'Morning Yoga',
    action: 'class completed',
    time: '1 hour ago',
    status: 'completed'
  },
  {
    id: 3,
    type: 'checkout',
    user: 'Mike Johnson',
    action: 'checked out',
    time: '1 hour ago',
    status: 'completed'
  },
  {
    id: 4,
    type: 'session',
    user: 'PT with Emma Davis',
    action: 'session started',
    time: '2 hours ago',
    status: 'completed'
  },
  {
    id: 5,
    type: 'checkin',
    user: 'Alex Thompson',
    action: 'checked in',
    time: '3 hours ago',
    status: 'completed'
  },
  {
    id: 6,
    type: 'class',
    user: 'HIIT Bootcamp',
    action: 'class started',
    time: '4 hours ago',
    status: 'completed'
  }
];

export default function RecentActivity() {
  const getActivityIcon = (type: string) => {
    switch(type) {
      case 'checkin': return 'ri-login-circle-line';
      case 'checkout': return 'ri-logout-circle-line';
      case 'class': return 'ri-play-circle-line';
      case 'session': return 'ri-user-heart-line';
      default: return 'ri-information-line';
    }
  };

  const getActivityColor = (type: string) => {
    switch(type) {
      case 'checkin': return 'text-green-400';
      case 'checkout': return 'text-orange-400';
      case 'class': return 'text-blue-400';
      case 'session': return 'text-purple-400';
      default: return 'text-gray-400';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
    >
      <div className="mb-6">
        <h2 className="text-xl font-bold text-white mb-2">Recent Activity</h2>
        <p className="text-gray-400 text-sm">Latest gym activities</p>
      </div>

      <div className="space-y-4">
        {recentActivities.map((activity, index) => (
          <motion.div
            key={activity.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-800/30 transition-all duration-200"
          >
            <div className={`w-10 h-10 rounded-full bg-gray-800/50 flex items-center justify-center ${getActivityColor(activity.type)}`}>
              <i className={`${getActivityIcon(activity.type)} text-lg`}></i>
            </div>
            
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-white font-medium">{activity.user}</span>
                <span className="text-gray-400 text-sm">{activity.action}</span>
              </div>
              <div className="text-gray-500 text-xs">{activity.time}</div>
            </div>
            
            <div className={`w-2 h-2 rounded-full ${
              activity.status === 'active' ? 'bg-green-500' : 'bg-gray-600'
            }`}></div>
          </motion.div>
        ))}
      </div>

      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="w-full mt-4 py-2 text-blue-400 hover:text-blue-300 text-sm font-medium hover:bg-blue-500/10 rounded-lg transition-all duration-200"
      >
        View All Activity
      </motion.button>
    </motion.div>
  );
}
