'use client';

import { motion } from 'framer-motion';
import { Trophy, Medal, Star, Award } from 'lucide-react';
import { MemberAchievements, Achievement } from '@/types/member';

interface AchievementsProps {
  achievements: MemberAchievements | null;
}

const getAchievementIcon = (icon: Achievement['icon']) => {
  switch (icon) {
    case 'trophy':
      return Trophy;
    case 'medal':
      return Medal;
    case 'star':
      return Star;
    default:
      return Award;
  }
};

const getAchievementGradient = (type: Achievement['type']) => {
  switch (type) {
    case 'STREAK':
      return 'from-yellow-600/20 to-yellow-800/20 border-yellow-800/30';
    case 'GOAL':
      return 'from-purple-600/20 to-purple-800/20 border-purple-800/30';
    case 'MILESTONE':
      return 'from-green-600/20 to-green-800/20 border-green-800/30';
    default:
      return 'from-gray-600/20 to-gray-800/20 border-gray-800/30';
  }
};

const getAchievementIconColor = (type: Achievement['type']) => {
  switch (type) {
    case 'STREAK':
      return 'text-yellow-400';
    case 'GOAL':
      return 'text-purple-400';
    case 'MILESTONE':
      return 'text-green-400';
    default:
      return 'text-gray-400';
  }
};

export function Achievements({ achievements }: AchievementsProps) {
  if (!achievements) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6"
      >
        <div className="flex items-center justify-center h-32">
          <div className="text-gray-400 text-center">
            <Trophy className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Loading achievements...</p>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-yellow-600/20 rounded-lg">
            <Trophy className="w-5 h-5 text-yellow-400" />
          </div>
          <h3 className="text-lg font-semibold text-white">Achievements</h3>
        </div>
        <span className="text-sm text-gray-400">{achievements.total} total</span>
      </div>

      {achievements.recent.length === 0 ? (
        <div className="text-center py-8">
          <Trophy className="w-12 h-12 mx-auto mb-3 text-gray-600" />
          <p className="text-gray-400 text-sm">No achievements yet</p>
          <p className="text-gray-500 text-xs mt-1">Keep working out to earn your first achievement!</p>
        </div>
      ) : (
        <div className="space-y-3">
          <h4 className="text-sm font-medium text-gray-300 mb-3">Recent Accomplishments</h4>
          {achievements.recent.map((achievement, index) => {
            const IconComponent = getAchievementIcon(achievement.icon);
            const gradientClass = getAchievementGradient(achievement.type);
            const iconColorClass = getAchievementIconColor(achievement.type);

            return (
              <motion.div
                key={achievement.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                className={`bg-gradient-to-r ${gradientClass} rounded-lg border p-4`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0">
                    <IconComponent className={`w-5 h-5 ${iconColorClass}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h5 className="text-white font-medium text-sm mb-1">
                      {achievement.title}
                    </h5>
                    <p className="text-gray-300 text-xs mb-2 leading-relaxed">
                      {achievement.description}
                    </p>
                    <p className="text-gray-400 text-xs">
                      Completed {new Date(achievement.completedAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}