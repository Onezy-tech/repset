import React from 'react';

interface GymLimitBadgeProps {
  currentCount: number;
  limit: number;
  planName: string;
  className?: string;
}

export function GymLimitBadge({ currentCount, limit, planName, className = '' }: GymLimitBadgeProps) {
  const isUnlimited = limit === -1;
  const isAtLimit = !isUnlimited && currentCount >= limit;
  const isNearLimit = !isUnlimited && currentCount >= limit * 0.8;

  const getBadgeColor = () => {
    if (isAtLimit) return 'bg-red-900/30 border-red-700/50 text-red-400';
    if (isNearLimit) return 'bg-yellow-900/30 border-yellow-700/50 text-yellow-400';
    return 'bg-green-900/30 border-green-700/50 text-green-400';
  };

  const getIcon = () => {
    if (isAtLimit) return 'ri-error-warning-line';
    if (isNearLimit) return 'ri-alert-line';
    return 'ri-checkbox-circle-line';
  };

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-sm ${getBadgeColor()} ${className}`}>
      <i className={getIcon()}></i>
      <span className="font-medium">{planName}</span>
      <span className="text-gray-400">•</span>
      <span>
        {currentCount} / {isUnlimited ? 'Unlimited' : limit} gym{limit === 1 ? '' : 's'}
      </span>
    </div>
  );
}

interface GymLimitInfoProps {
  gymLimitData: {
    currentCount: number;
    limit: number;
    planName: string;
    canCreateGym: boolean;
  };
  showUpgradeMessage?: boolean;
  className?: string;
}

export function GymLimitInfo({ gymLimitData, showUpgradeMessage = true, className = '' }: GymLimitInfoProps) {
  const { currentCount, limit, planName, canCreateGym } = gymLimitData;

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex items-center justify-center">
        <GymLimitBadge
          currentCount={currentCount}
          limit={limit}
          planName={planName}
        />
      </div>
      
      {!canCreateGym && showUpgradeMessage && (
        <div className="p-3 bg-red-900/30 border border-red-700/50 rounded-lg">
          <div className="flex items-start gap-2 text-red-400 text-sm">
            <i className="ri-error-warning-line mt-0.5 flex-shrink-0"></i>
            <div>
              <p className="font-medium mb-1">Gym Limit Reached</p>
              <p className="text-red-300">
                You've reached your limit of {limit} gym{limit === 1 ? '' : 's'} for the {planName} plan. 
                Upgrade your plan to create more gyms and unlock additional features.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
