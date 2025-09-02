'use client';

import { motion } from 'framer-motion';
import { Calendar, Dumbbell, Users, Flame, Heart } from 'lucide-react';
import { MemberStats as MemberStatsType } from '@/types/member';

interface MemberStatsProps {
  stats: MemberStatsType | null;
}

export function MemberStats({ stats }: MemberStatsProps) {
  if (!stats) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6"
      >
        <div className="flex items-center justify-center h-32">
          <div className="text-gray-400 text-center">
            <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Loading member stats...</p>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
      className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6"
    >
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-blue-600/20 rounded-lg">
          <Users className="w-5 h-5 text-blue-400" />
        </div>
        <h3 className="text-lg font-semibold text-white">Member Stats</h3>
      </div>

      <div className="space-y-4">
        {/* Member Since */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Calendar className="w-4 h-4 text-gray-400" />
            <span className="text-gray-300 text-sm">Member Since</span>
          </div>
          <span className="text-white font-medium">{stats.memberSince}</span>
        </div>

        {/* Total Workouts */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Dumbbell className="w-4 h-4 text-gray-400" />
            <span className="text-gray-300 text-sm">Total Workouts</span>
          </div>
          <span className="text-white font-medium">{stats.totalWorkouts}</span>
        </div>

        {/* Classes Attended */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Users className="w-4 h-4 text-gray-400" />
            <span className="text-gray-300 text-sm">Classes Attended</span>
          </div>
          <span className="text-white font-medium">{stats.classesAttended}</span>
        </div>

        {/* Current Streak - Highlighted in red */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Flame className="w-4 h-4 text-red-400" />
            <span className="text-gray-300 text-sm">Current Streak</span>
          </div>
          <span className="text-red-400 font-medium">{stats.currentStreak} days</span>
        </div>

        {/* Favorite Class */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Heart className="w-4 h-4 text-gray-400" />
            <span className="text-gray-300 text-sm">Favorite Class</span>
          </div>
          <span className="text-white font-medium">{stats.favoriteClass}</span>
        </div>
      </div>
    </motion.div>
  );
}