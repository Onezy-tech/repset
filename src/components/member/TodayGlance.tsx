"use client";

import React from "react";
import { motion } from "framer-motion";
import { 
  Clock, 
  Flame, 
  QrCode, 
  Calendar, 
  Bell, 
  CheckCircle, 
  Trophy,
  Users,
  MapPin
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TodayGlanceProps, TodayData, ClassItem, NotificationItem } from "@/types/member/today";

/**
 * Format time display
 */
const formatTime = (timeString: string) => {
  return new Date(timeString).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

/**
 * Format current date display
 */
const formatCurrentDate = () => {
  return new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
};

/**
 * Get difficulty badge color
 */
const getDifficultyColor = (difficulty: string) => {
  switch (difficulty) {
    case 'Low':
      return 'bg-green-500/20 text-green-400 border-green-500/30';
    case 'Medium':
      return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
    case 'High':
      return 'bg-red-500/20 text-red-400 border-red-500/30';
    default:
      return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
  }
};

/**
 * Get category badge color
 */
const getCategoryColor = (category: string) => {
  switch (category) {
    case 'Cardio':
      return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    case 'Strength':
      return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
    case 'Flexibility':
      return 'bg-pink-500/20 text-pink-400 border-pink-500/30';
    default:
      return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
  }
};

/**
 * Get notification icon based on type
 */
const getNotificationIcon = (type: string) => {
  switch (type) {
    case 'CLASS_REMINDER':
      return <Clock className="h-4 w-4" />;
    case 'PAYMENT_SUCCESS':
      return <CheckCircle className="h-4 w-4" />;
    case 'ACHIEVEMENT':
      return <Trophy className="h-4 w-4" />;
    default:
      return <Bell className="h-4 w-4" />;
  }
};

/**
 * Attendance Card Component
 */
const AttendanceCard: React.FC<{ data: TodayData['attendance'] }> = ({ data }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3, delay: 0.1 }}
    className="bg-gradient-to-br from-blue-600/20 to-blue-800/20 backdrop-blur-sm border border-blue-500/30 rounded-xl p-6"
  >
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-lg font-semibold text-white">Attendance</h3>
      <Clock className="h-5 w-5 text-blue-400" />
    </div>
    
    <div className="space-y-4">
      <div>
        <p className="text-blue-200 text-sm mb-1">Last Check-in</p>
        <p className="text-white font-medium">{formatTime(data.lastCheckIn)}</p>
      </div>
      
      <div className="flex items-center gap-2">
        <Flame className="h-5 w-5 text-orange-400" />
        <span className="text-white font-medium">{data.weekStreak} day streak</span>
      </div>
      
      <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
        <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white">
          <QrCode className="h-4 w-4 mr-2" />
          Check Out
        </Button>
      </motion.div>
    </div>
  </motion.div>
);

/**
 * Upcoming Classes Card Component
 */
const UpcomingClassesCard: React.FC<{ classes: ClassItem[] }> = ({ classes }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3, delay: 0.2 }}
    className="bg-gradient-to-br from-purple-600/20 to-purple-800/20 backdrop-blur-sm border border-purple-500/30 rounded-xl p-6"
  >
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-lg font-semibold text-white">Upcoming Classes</h3>
      <Calendar className="h-5 w-5 text-purple-400" />
    </div>
    
    <div className="space-y-3">
      {classes.length > 0 ? (
        classes.slice(0, 2).map((classItem, index) => (
          <motion.div
            key={classItem.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.1 * index }}
            className="bg-gray-800/30 rounded-lg p-4 border border-gray-700"
          >
            <div className="flex items-start justify-between mb-2">
              <div>
                <h4 className="text-white font-medium text-sm">{classItem.title}</h4>
                <p className="text-purple-200 text-xs">{classItem.instructor.name}</p>
              </div>
              <div className="flex gap-1">
                <Badge className={cn("text-xs", getDifficultyColor(classItem.difficulty))}>
                  {classItem.difficulty}
                </Badge>
                <Badge className={cn("text-xs", getCategoryColor(classItem.category))}>
                  {classItem.category}
                </Badge>
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-gray-300">
                <Clock className="h-3 w-3" />
                <span>{formatTime(classItem.time)}</span>
                <Users className="h-3 w-3 ml-2" />
                <span>{classItem.capacity.current}/{classItem.capacity.max}</span>
              </div>
              
              {classItem.registered ? (
                <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-xs">
                  Registered
                </Badge>
              ) : (
                <Button size="sm" className="bg-purple-600 hover:bg-purple-700 text-white text-xs px-3 py-1">
                  Register
                </Button>
              )}
            </div>
          </motion.div>
        ))
      ) : (
        <div className="text-center py-4">
          <Calendar className="h-8 w-8 text-gray-400 mx-auto mb-2" />
          <p className="text-gray-400 text-sm">No upcoming classes today</p>
        </div>
      )}
    </div>
  </motion.div>
);

/**
 * Notifications Card Component
 */
const NotificationsCard: React.FC<{ notifications: NotificationItem[] }> = ({ notifications }) => {
  const unreadCount = notifications.filter(n => !n.read).length;
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.3 }}
      className="bg-gradient-to-br from-green-600/20 to-green-800/20 backdrop-blur-sm border border-green-500/30 rounded-xl p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-semibold text-white">Notifications</h3>
          {unreadCount > 0 && (
            <Badge className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
              {unreadCount}
            </Badge>
          )}
        </div>
        <Bell className="h-5 w-5 text-green-400" />
      </div>
      
      <div className="space-y-3">
        {notifications.length > 0 ? (
          notifications.slice(0, 3).map((notification, index) => (
            <motion.div
              key={notification.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.1 * index }}
              className={cn(
                "bg-gray-800/30 rounded-lg p-3 border border-gray-700 flex items-start gap-3",
                !notification.read && "border-green-500/50"
              )}
            >
              <div className="text-green-400 mt-0.5">
                {getNotificationIcon(notification.type)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium truncate">
                  {notification.title}
                </p>
                <p className="text-gray-400 text-xs">{notification.time}</p>
              </div>
              {!notification.read && (
                <div className="w-2 h-2 bg-red-500 rounded-full flex-shrink-0 mt-2"></div>
              )}
            </motion.div>
          ))
        ) : (
          <div className="text-center py-4">
            <Bell className="h-8 w-8 text-gray-400 mx-auto mb-2" />
            <p className="text-gray-400 text-sm">No new notifications</p>
          </div>
        )}
        
        {notifications.length > 3 && (
          <Button variant="ghost" className="w-full text-green-400 hover:bg-green-800/20 text-sm">
            View All ({notifications.length})
          </Button>
        )}
      </div>
    </motion.div>
  );
};

/**
 * Loading state component
 */
const LoadingState = () => (
  <div className="space-y-6">
    {/* Date Header Skeleton */}
    <div className="h-8 bg-gray-700 rounded w-48 animate-pulse"></div>
    
    {/* Cards Grid Skeleton */}
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {[1, 2, 3].map((i) => (
        <div key={i} className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 animate-pulse">
          <div className="space-y-4">
            <div className="h-6 bg-gray-700 rounded w-1/2"></div>
            <div className="space-y-2">
              <div className="h-4 bg-gray-700 rounded w-3/4"></div>
              <div className="h-4 bg-gray-700 rounded w-1/2"></div>
            </div>
            <div className="h-10 bg-gray-700 rounded"></div>
          </div>
        </div>
      ))}
    </div>
  </div>
);

/**
 * TodayGlance component with three gradient cards
 */
export const TodayGlance: React.FC<TodayGlanceProps> = ({
  data,
  isLoading = false,
  className,
  gymId,
}) => {
  // TODO: Add TRPC hook integration when gymId is provided
  // const hookData = gymId ? useMemberToday(gymId) : { data: undefined, isLoading: false };
  // const todayData = data ?? hookData.data;
  // const loading = isLoading || hookData.isLoading;
  
  const todayData = data;
  const loading = isLoading;

  // Show loading state
  if (loading) {
    return <LoadingState />;
  }

  // Mock data for development (remove when TRPC is integrated)
  const mockData: TodayData = todayData || {
    attendance: {
      lastCheckIn: new Date().toISOString(),
      nextCheckOut: null,
      weekStreak: 5,
    },
    classes: [
      {
        id: "1",
        title: "Morning Yoga",
        instructor: {
          name: "Sarah Johnson",
          avatar: "https://api.readdy.ai/avatar/sarah-johnson",
        },
        time: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(), // 2 hours from now
        date: new Date().toISOString(),
        capacity: { current: 12, max: 20 },
        status: "ACTIVE",
        registered: true,
        difficulty: "Low",
        category: "Flexibility",
      },
      {
        id: "2",
        title: "HIIT Training",
        instructor: {
          name: "Mike Chen",
          avatar: "https://api.readdy.ai/avatar/mike-chen",
        },
        time: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(), // 4 hours from now
        date: new Date().toISOString(),
        capacity: { current: 18, max: 20 },
        status: "ACTIVE",
        registered: false,
        difficulty: "High",
        category: "Cardio",
      },
    ],
    notifications: [
      {
        id: "1",
        type: "CLASS_REMINDER",
        title: "Morning Yoga starts in 30 minutes",
        time: "30 min ago",
        read: false,
      },
      {
        id: "2",
        type: "ACHIEVEMENT",
        title: "Congratulations! 5-day streak achieved",
        time: "2 hours ago",
        read: false,
      },
      {
        id: "3",
        type: "PAYMENT_SUCCESS",
        title: "Monthly subscription renewed successfully",
        time: "1 day ago",
        read: true,
      },
    ],
  };

  return (
    <div className={cn("w-full", className)}>
      {/* Date Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mb-6"
      >
        <h2 className="text-2xl font-bold text-white">{formatCurrentDate()}</h2>
        <p className="text-gray-400 text-sm">Here's what's happening today</p>
      </motion.div>

      {/* Three Gradient Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <AttendanceCard data={mockData.attendance} />
        <UpcomingClassesCard classes={mockData.classes} />
        <NotificationsCard notifications={mockData.notifications} />
      </div>
    </div>
  );
};

export default TodayGlance;