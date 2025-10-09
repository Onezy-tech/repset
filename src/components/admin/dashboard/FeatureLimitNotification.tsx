'use client';

import { motion } from 'framer-motion';
import { useResourceLimit } from '@/hooks/usePermissions';

interface FeatureLimitNotificationProps {
  featureCode: string;
  resourceType: string;
  currentCount: number;
}

export default function FeatureLimitNotification({ 
  featureCode, 
  resourceType, 
  currentCount 
}: FeatureLimitNotificationProps) {
  const { 
    canCreate, 
    limit, 
    remaining, 
    isUnlimited, 
    isAtLimit, 
    isLoading 
  } = useResourceLimit(featureCode, resourceType, currentCount);

  if (isLoading || isUnlimited || !limit) {
    return null;
  }

  // Only show notification if user is approaching the limit or at the limit
  const warningThreshold = Math.ceil(limit * 0.8); // Show warning at 80% of limit
  const shouldShowWarning = currentCount >= warningThreshold;

  if (!shouldShowWarning) {
    return null;
  }

  const getNotificationConfig = () => {
    if (isAtLimit) {
      return {
        icon: 'ri-error-warning-line',
        title: 'Limit Reached',
        message: `You've reached the maximum number of ${resourceType.replace('max', '').toLowerCase()} (${limit}) for your plan.`,
        bgClass: 'from-red-600/10 to-orange-600/10',
        borderClass: 'border-red-500/20',
        iconBg: 'bg-red-500/20',
        iconColor: 'text-red-400',
        actionColor: 'bg-red-600 hover:bg-red-700'
      };
    } else {
      return {
        icon: 'ri-alarm-warning-line',
        title: 'Approaching Limit',
        message: `You're using ${currentCount} of ${limit} ${resourceType.replace('max', '').toLowerCase()}. Consider upgrading to avoid hitting limits.`,
        bgClass: 'from-yellow-600/10 to-orange-600/10',
        borderClass: 'border-yellow-500/20',
        iconBg: 'bg-yellow-500/20',
        iconColor: 'text-yellow-400',
        actionColor: 'bg-yellow-600 hover:bg-yellow-700'
      };
    }
  };

  const config = getNotificationConfig();

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-gradient-to-r ${config.bgClass} border ${config.borderClass} rounded-xl p-4`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 ${config.iconBg} rounded-lg flex items-center justify-center`}>
            <i className={`${config.icon} ${config.iconColor} text-xl`}></i>
          </div>
          <div>
            <h3 className="text-white font-semibold">{config.title}</h3>
            <p className="text-gray-300 text-sm">
              {config.message}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-white font-semibold">
              {currentCount}/{limit}
            </div>
            <div className="text-gray-400 text-xs">
              {remaining} remaining
            </div>
          </div>
          
          <button className={`px-4 py-2 ${config.actionColor} text-white rounded-lg transition-colors text-sm`}>
            Upgrade Plan
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mt-3">
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span>Usage</span>
          <span>{Math.round((currentCount / limit) * 100)}%</span>
        </div>
        <div className="w-full bg-gray-700 rounded-full h-2">
          <div 
            className={`h-2 rounded-full transition-all duration-300 ${
              isAtLimit ? 'bg-gradient-to-r from-red-500 to-red-600' :
              currentCount >= warningThreshold ? 'bg-gradient-to-r from-yellow-500 to-orange-500' :
              'bg-gradient-to-r from-green-500 to-emerald-500'
            }`}
            style={{ width: `${Math.min((currentCount / limit) * 100, 100)}%` }}
          ></div>
        </div>
      </div>
    </motion.div>
  );
}