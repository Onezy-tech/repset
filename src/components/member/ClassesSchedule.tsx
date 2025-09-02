'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Calendar, 
  List, 
  Clock, 
  Users, 
  MapPin,
  CheckCircle,
  XCircle,
  UserPlus,
  Eye,
  TrendingUp,
  Target,
  Award,
  Activity
} from 'lucide-react';
import { ClassesScheduleProps, ViewMode, ClassCardProps } from '@/types/member/classes';
import { ClassItem } from '@/types/member/today';
import { mockClassesData } from './ClassesSchedule.mock';

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.3 }
  }
};

// Difficulty badge component
const DifficultyBadge: React.FC<{ difficulty: ClassItem['difficulty'] }> = ({ difficulty }) => {
  const getDifficultyColor = (diff: ClassItem['difficulty']) => {
    switch (diff) {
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

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getDifficultyColor(difficulty)}`}>
      {difficulty}
    </span>
  );
};

// Category badge component
const CategoryBadge: React.FC<{ category: ClassItem['category'] }> = ({ category }) => {
  const getCategoryColor = (cat: ClassItem['category']) => {
    switch (cat) {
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

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getCategoryColor(category)}`}>
      {category}
    </span>
  );
};

// Registration status badge component
const RegistrationBadge: React.FC<{ registered: boolean; status: ClassItem['status'] }> = ({ registered, status }) => {
  if (registered) {
    return (
      <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-400 border border-green-500/30">
        Registered
      </span>
    );
  }

  if (status === 'FULL') {
    return (
      <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-500/20 text-red-400 border border-red-500/30">
        Full
      </span>
    );
  }

  return (
    <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-500/20 text-blue-400 border border-blue-500/30">
      Available
    </span>
  );
};

// Capacity progress bar component
const CapacityBar: React.FC<{ current: number; max: number }> = ({ current, max }) => {
  const percentage = Math.round((current / max) * 100);
  
  const getGradientColor = (percent: number) => {
    if (percent >= 90) return 'from-red-500 to-red-600';
    if (percent >= 70) return 'from-yellow-500 to-orange-500';
    return 'from-green-500 to-blue-500';
  };

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-gray-400">
        <span>{current}/{max}</span>
        <span>{percentage}% full</span>
      </div>
      <div className="w-full bg-gray-700 rounded-full h-2">
        <div 
          className={`h-2 rounded-full bg-gradient-to-r ${getGradientColor(percentage)} transition-all duration-300`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};

// Individual class card component
const ClassCard: React.FC<ClassCardProps> = ({ 
  classItem, 
  index, 
  onRegister, 
  onCancel, 
  onJoinWaitlist, 
  onViewDetails 
}) => {
  const handleAction = () => {
    if (classItem.registered) {
      onCancel(classItem.id);
    } else if (classItem.status === 'FULL') {
      onJoinWaitlist(classItem.id);
    } else {
      onRegister(classItem.id);
    }
  };

  const getActionButton = () => {
    if (classItem.registered) {
      return (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleAction}
          className="flex items-center gap-2 px-3 py-2 bg-red-600/20 text-red-400 border border-red-600/30 rounded-lg hover:bg-red-600/30 transition-colors text-sm"
        >
          <XCircle className="w-4 h-4" />
          Cancel
        </motion.button>
      );
    }

    if (classItem.status === 'FULL') {
      return (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleAction}
          className="flex items-center gap-2 px-3 py-2 bg-yellow-600/20 text-yellow-400 border border-yellow-600/30 rounded-lg hover:bg-yellow-600/30 transition-colors text-sm"
        >
          <UserPlus className="w-4 h-4" />
          Join Waitlist
        </motion.button>
      );
    }

    return (
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={handleAction}
        className="flex items-center gap-2 px-3 py-2 bg-green-600/20 text-green-400 border border-green-600/30 rounded-lg hover:bg-green-600/30 transition-colors text-sm"
      >
        <CheckCircle className="w-4 h-4" />
        Register
      </motion.button>
    );
  };

  return (
    <motion.div
      variants={itemVariants}
      initial="hidden"
      animate="visible"
      transition={{ delay: index * 0.1 }}
      className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 hover:bg-gray-900/70 transition-all duration-300"
    >
      {/* Header with instructor and time */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-700">
            <img 
              src={classItem.instructor.avatar} 
              alt={classItem.instructor.name}
              className="w-full h-full object-cover"
              onError={(e) => {
                // Fallback to placeholder if image fails to load
                const target = e.target as HTMLImageElement;
                target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(classItem.instructor.name)}&background=374151&color=ffffff&size=48`;
              }}
            />
          </div>
          <div>
            <h3 className="font-semibold text-white text-lg">{classItem.title}</h3>
            <p className="text-gray-400 text-sm">{classItem.instructor.name}</p>
          </div>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-1 text-gray-400 text-sm mb-1">
            <Clock className="w-4 h-4" />
            {classItem.time}
          </div>
          <RegistrationBadge registered={classItem.registered} status={classItem.status} />
        </div>
      </div>

      {/* Badges */}
      <div className="flex items-center gap-2 mb-4">
        <DifficultyBadge difficulty={classItem.difficulty} />
        <CategoryBadge category={classItem.category} />
      </div>

      {/* Capacity */}
      <div className="mb-4">
        <CapacityBar current={classItem.capacity.current} max={classItem.capacity.max} />
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        {getActionButton()}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onViewDetails(classItem.id)}
          className="flex items-center gap-2 px-3 py-2 bg-gray-700/50 text-gray-300 border border-gray-600 rounded-lg hover:bg-gray-700 transition-colors text-sm"
        >
          <Eye className="w-4 h-4" />
          Details
        </motion.button>
      </div>
    </motion.div>
  );
};

// Quick stats component
const QuickStats: React.FC<{ data?: ClassesScheduleProps['data'] }> = ({ data }) => {
  if (!data?.stats) return null;

  const { stats } = data;
  const statItems = [
    { label: 'Available Today', value: stats.availableToday, icon: Activity, color: 'text-blue-400' },
    { label: 'Registered', value: stats.registered, icon: CheckCircle, color: 'text-green-400' },
    { label: 'This Week', value: stats.thisWeek, icon: TrendingUp, color: 'text-purple-400' },
    { label: 'Total Attended', value: stats.totalAttended, icon: Award, color: 'text-yellow-400' },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {statItems.map((stat, index) => (
        <motion.div
          key={stat.label}
          variants={itemVariants}
          initial="hidden"
          animate="visible"
          transition={{ delay: index * 0.1 }}
          className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-4 text-center"
        >
          <stat.icon className={`w-6 h-6 mx-auto mb-2 ${stat.color}`} />
          <div className="text-2xl font-bold text-white mb-1">{stat.value}</div>
          <div className="text-xs text-gray-400">{stat.label}</div>
        </motion.div>
      ))}
    </div>
  );
};

// Main ClassesSchedule component
export const ClassesSchedule: React.FC<ClassesScheduleProps> = ({ 
  data = mockClassesData, 
  isLoading = false, 
  className = '',
  gymId 
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  // Mock handlers - these would be connected to TRPC mutations
  const handleRegister = (classId: string) => {
    console.log('Register for class:', classId);
    // TODO: Implement TRPC mutation for class registration
  };

  const handleCancel = (classId: string) => {
    console.log('Cancel class registration:', classId);
    // TODO: Implement TRPC mutation for canceling registration
  };

  const handleJoinWaitlist = (classId: string) => {
    console.log('Join waitlist for class:', classId);
    // TODO: Implement TRPC mutation for joining waitlist
  };

  const handleViewDetails = (classId: string) => {
    console.log('View class details:', classId);
    // TODO: Implement class details modal or navigation
  };

  if (isLoading) {
    return (
      <div className={`space-y-6 ${className}`}>
        <div className="animate-pulse">
          <div className="h-8 bg-gray-700 rounded w-1/3 mb-4"></div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-20 bg-gray-700 rounded-xl"></div>
            ))}
          </div>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-700 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className={`space-y-6 ${className}`}
    >
      {/* Header with view toggle */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">Classes Schedule</h2>
        <div className="flex items-center gap-2 bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg p-1">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${
              viewMode === 'list' 
                ? 'bg-red-600 text-white' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <List className="w-4 h-4" />
            List
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setViewMode('calendar')}
            className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${
              viewMode === 'calendar' 
                ? 'bg-red-600 text-white' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Calendar
          </motion.button>
        </div>
      </div>
      {/* Quick Stats */}
      <QuickStats data={data} />

      {/* Content based on view mode */}
      <AnimatePresence mode="wait">
        {viewMode === 'list' ? (
          <motion.div
            key="list-view"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            {data?.classes && data.classes.length > 0 ? (
              data.classes.map((classItem, index) => (
                <ClassCard
                  key={classItem.id}
                  classItem={classItem}
                  index={index}
                  onRegister={handleRegister}
                  onCancel={handleCancel}
                  onJoinWaitlist={handleJoinWaitlist}
                  onViewDetails={handleViewDetails}
                />
              ))
            ) : (
              <motion.div
                variants={itemVariants}
                className="text-center py-12 bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl"
              >
                <Calendar className="w-12 h-12 text-gray-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-300 mb-2">No Classes Available</h3>
                <p className="text-gray-500">Check back later for new class schedules.</p>
              </motion.div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="calendar-view"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="text-center py-12 bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl"
          >
            <Calendar className="w-16 h-16 text-gray-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-300 mb-2">Interactive Calendar Coming Soon</h3>
            <p className="text-gray-500 mb-4">We're working on an interactive calendar view for better class scheduling.</p>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setViewMode('list')}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              View List Instead
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};