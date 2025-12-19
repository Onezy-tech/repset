'use client';

import { motion } from 'framer-motion';

export default function TodayGlance() {
  const todayData = {
    attendance: {
      lastCheckIn: '09:30 AM',
      nextCheckOut: null,
      weekStreak: 5
    },
    classes: [
      {
        id: '1',
        title: 'HIIT Training',
        instructor: 'Sarah Johnson',
        time: '6:00 PM',
        status: 'REGISTERED',
        capacity: { current: 12, max: 15 }
      },
      {
        id: '2',
        title: 'Yoga Flow',
        instructor: 'Mike Chen',
        time: '7:30 PM',
        status: 'AVAILABLE',
        capacity: { current: 8, max: 12 }
      }
    ],
    notifications: [
      {
        id: '1',
        type: 'CLASS_REMINDER',
        title: 'HIIT Training starts in 2 hours',
        time: '1 hour ago',
        read: false
      },
      {
        id: '2',
        type: 'PAYMENT_SUCCESS',
        title: 'Monthly payment processed successfully',
        time: '2 hours ago',
        read: false
      },
      {
        id: '3',
        type: 'ACHIEVEMENT',
        title: 'You completed your 5-day streak!',
        time: '1 day ago',
        read: true
      }
    ]
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'CLASS_REMINDER':
        return 'ri-time-line';
      case 'PAYMENT_SUCCESS':
        return 'ri-check-line';
      case 'ACHIEVEMENT':
        return 'ri-trophy-line';
      default:
        return 'ri-notification-line';
    }
  };

  const unreadCount = todayData.notifications.filter(n => !n.read).length;

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white">Today at a Glance</h2>
        <div className="text-sm text-gray-400">
          {new Date().toLocaleDateString('en-US', { 
            weekday: 'long', 
            month: 'short', 
            day: 'numeric' 
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Attendance Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="bg-gradient-to-br from-blue-600/10 to-blue-800/10 border border-blue-600/20 rounded-lg p-4"
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-white font-semibold text-sm">Attendance</h3>
            <i className="ri-calendar-check-line text-blue-400 text-lg"></i>
          </div>
          
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-400 text-xs">Last Check-in</span>
              <span className="text-white text-sm font-medium">{todayData.attendance.lastCheckIn}</span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-gray-400 text-xs">Week Streak</span>
              <div className="flex items-center space-x-1">
                <i className="ri-fire-line text-orange-400 text-sm"></i>
                <span className="text-white text-sm font-medium">{todayData.attendance.weekStreak} days</span>
              </div>
            </div>

            <button className="w-full mt-3 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors">
              <i className="ri-qr-scan-line mr-2"></i>
              Check Out
            </button>
          </div>
        </motion.div>

        {/* Classes Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-gradient-to-br from-purple-600/10 to-purple-800/10 border border-purple-600/20 rounded-lg p-4"
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-white font-semibold text-sm">Upcoming Classes</h3>
            <i className="ri-group-line text-purple-400 text-lg"></i>
          </div>
          
          <div className="space-y-3">
            {todayData.classes.slice(0, 2).map((classItem) => (
              <div key={classItem.id} className="space-y-2">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="text-white text-sm font-medium">{classItem.title}</div>
                    <div className="text-gray-400 text-xs">{classItem.instructor} • {classItem.time}</div>
                  </div>
                  <div className={`px-2 py-1 rounded-full text-xs ${
                    classItem.status === 'REGISTERED' 
                      ? 'bg-green-400/20 text-green-400' 
                      : 'bg-gray-600/20 text-gray-400'
                  }`}>
                    {classItem.status === 'REGISTERED' ? 'Registered' : 'Available'}
                  </div>
                </div>
                
                <div className="flex justify-between items-center">
                  <div className="text-xs text-gray-400">
                    {classItem.capacity.current}/{classItem.capacity.max} spots
                  </div>
                  <button className={`px-3 py-1 text-xs rounded transition-colors ${
                    classItem.status === 'REGISTERED'
                      ? 'bg-red-600/20 text-red-400 hover:bg-red-600/30'
                      : 'bg-purple-600/20 text-purple-400 hover:bg-purple-600/30'
                  }`}>
                    {classItem.status === 'REGISTERED' ? 'Cancel' : 'Join'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Notifications Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="bg-gradient-to-br from-green-600/10 to-green-800/10 border border-green-600/20 rounded-lg p-4"
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-white font-semibold text-sm">Notifications</h3>
            <div className="flex items-center space-x-1">
              <i className="ri-notification-line text-green-400 text-lg"></i>
              {unreadCount > 0 && (
                <span className="bg-red-600 text-white text-xs px-1.5 py-0.5 rounded-full">
                  {unreadCount}
                </span>
              )}
            </div>
          </div>
          
          <div className="space-y-3 max-h-32 overflow-y-auto">
            {todayData.notifications.slice(0, 3).map((notification) => (
              <div key={notification.id} className={`flex items-start space-x-2 p-2 rounded ${
                !notification.read ? 'bg-gray-800/50' : ''
              }`}>
                <i className={`${getNotificationIcon(notification.type)} text-green-400 text-sm mt-0.5`}></i>
                <div className="flex-1 min-w-0">
                  <div className={`text-xs ${!notification.read ? 'text-white font-medium' : 'text-gray-400'}`}>
                    {notification.title}
                  </div>
                  <div className="text-xs text-gray-500">{notification.time}</div>
                </div>
                {!notification.read && (
                  <div className="w-2 h-2 bg-green-400 rounded-full flex-shrink-0 mt-1"></div>
                )}
              </div>
            ))}
          </div>

          <button className="w-full mt-3 px-3 py-2 bg-green-600/20 text-green-400 text-sm rounded-lg hover:bg-green-600/30 transition-colors">
            View All
          </button>
        </motion.div>
      </div>
    </div>
  );
}
