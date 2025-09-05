"use client";

import { getFieldDisplayName } from "@/lib/member/profile-completion";
import type { ProfileCompletionStatus } from "@/types/service";

interface ProfileCompletionStatusProps {
  completionStatus: ProfileCompletionStatus;
}

export function ProfileCompletionStatus({ completionStatus }: ProfileCompletionStatusProps) {
  if (completionStatus.isComplete) {
    return (
      <div className="bg-gradient-to-br from-green-800/50 to-green-900/50 backdrop-blur-lg border border-green-700/50 rounded-xl p-3 sm:p-4 transition-all duration-300 hover:border-green-600/70 hover:shadow-lg hover:shadow-green-900/20">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 sm:w-10 sm:h-10 bg-green-500/20 rounded-full flex items-center justify-center border border-green-500/30 flex-shrink-0">
            <i className="ri-check-line text-green-400 text-base sm:text-lg"></i>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-green-300 mb-1 text-sm sm:text-base">
              Profile Complete
            </h3>
            <p className="text-green-200 text-xs sm:text-sm">
              Your profile is 100% complete. You have access to all features!
            </p>
          </div>
          <div className="text-right flex-shrink-0">
            <div className="text-xl sm:text-2xl font-bold text-green-400">100%</div>
            <div className="text-xs text-green-300">Complete</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-blue-800/50 to-blue-900/50 backdrop-blur-lg border border-blue-700/50 rounded-xl p-3 sm:p-4 transition-all duration-300 hover:border-blue-600/70 hover:shadow-lg hover:shadow-blue-900/20">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 sm:w-10 sm:h-10 bg-blue-500/20 rounded-full flex items-center justify-center border border-blue-500/30 flex-shrink-0">
          <i className="ri-information-line text-blue-400 text-base sm:text-lg"></i>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-blue-300 text-sm sm:text-base">
              Complete Your Profile
            </h3>
            <div className="text-right flex-shrink-0">
              <div className="text-lg sm:text-xl font-bold text-blue-400">
                {completionStatus.completionPercentage}%
              </div>
              <div className="text-xs text-blue-300">Complete</div>
            </div>
          </div>
          
          {/* Progress Bar */}
          <div className="mb-3">
            <div className="w-full bg-gray-700/50 rounded-full h-2 border border-gray-600/50">
              <div 
                className="bg-gradient-to-r from-blue-500 to-blue-400 h-2 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${completionStatus.completionPercentage}%` }}
                role="progressbar"
                aria-valuenow={completionStatus.completionPercentage}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Profile completion: ${completionStatus.completionPercentage}%`}
              ></div>
            </div>
          </div>

          <p className="text-blue-200 text-xs sm:text-sm mb-3">
            Please fill in all required fields to access all features. Missing fields:
          </p>
          
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {completionStatus.missingFields.map((field) => (
              <span
                key={field}
                className="px-2 py-1 bg-blue-700/50 text-blue-200 text-xs rounded-md border border-blue-600/50 hover:bg-blue-600/50 transition-colors duration-200"
              >
                {getFieldDisplayName(field)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}