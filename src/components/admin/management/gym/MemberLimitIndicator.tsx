'use client';

import { useResourceLimit } from '@/hooks/usePermissions';
import { motion } from 'framer-motion';

interface MemberLimitIndicatorProps {
  currentMemberCount: number;
}

export default function MemberLimitIndicator({ currentMemberCount }: MemberLimitIndicatorProps) {
  const { 
    canCreate, 
    limit, 
    remaining, 
    isUnlimited, 
    isAtLimit,
    isLoading 
  } = useResourceLimit('CORE_MEMBER_MANAGEMENT', 'members', currentMemberCount);

  if (isLoading) {
    return (
      <div className="animate-pulse bg-gray-800 rounded-lg h-16"></div>
    );
  }

  if (isUnlimited) {
    return (
      <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
            <i className="ri-infinity-line text-green-400 text-lg"></i>
          </div>
          <div>
            <div className="text-green-400 font-semibold">Unlimited Members</div>
            <div className="text-green-300 text-sm">Add as many members as you need</div>
          </div>
        </div>
      </div>
    );
  }

  const usagePercentage = limit ? (currentMemberCount / limit) * 100 : 0;
  const getStatusColor = () => {
    if (isAtLimit) return 'text-red-400';
    if (usagePercentage > 80) return 'text-orange-400';
    if (usagePercentage > 60) return 'text-yellow-400';
    return 'text-green-400';
  };

  const getBgColor = () => {
    if (isAtLimit) return 'bg-red-500/10 border-red-500/20';
    if (usagePercentage > 80) return 'bg-orange-500/10 border-orange-500/20';
    if (usagePercentage > 60) return 'bg-yellow-500/10 border-yellow-500/20';
    return 'bg-green-500/10 border-green-500/20';
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`border rounded-lg p-4 ${getBgColor()}`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gray-700 rounded-lg flex items-center justify-center">
            <i className="ri-group-line text-gray-400 text-lg"></i>
          </div>
          <div>
            <div className={`font-semibold ${getStatusColor()}`}>
              Member Limit
            </div>
            <div className="text-gray-400 text-sm">
              {currentMemberCount} / {limit || 0} used
            </div>
          </div>
        </div>
        {!canCreate && (
          <div className="px-3 py-1 bg-red-500/20 text-red-400 text-xs rounded-full border border-red-500/30">
            Limit Reached
          </div>
        )}
      </div>
      
      {/* Progress Bar */}
      <div className="w-full bg-gray-800 rounded-full h-2 mb-2">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(usagePercentage, 100)}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className={`h-2 rounded-full ${
            isAtLimit 
              ? 'bg-red-500' 
              : usagePercentage > 80 
                ? 'bg-orange-500'
                : usagePercentage > 60
                  ? 'bg-yellow-500'
                  : 'bg-green-500'
          }`}
        />
      </div>

      <div className="flex justify-between items-center text-xs text-gray-400">
        <span>
          {remaining} remaining
        </span>
        <span>
          {usagePercentage.toFixed(0)}% used
        </span>
      </div>

      {isAtLimit && (
        <div className="mt-3 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
          <div className="flex items-start gap-2">
            <i className="ri-error-warning-line text-red-400 text-sm mt-0.5"></i>
            <div className="text-red-400 text-sm">
              <div className="font-medium">Member limit reached</div>
              <div className="text-red-300">Upgrade your plan to add more members</div>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}