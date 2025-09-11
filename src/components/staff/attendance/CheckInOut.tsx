
'use client';

import React, { useState } from 'react';

export default function CheckInOut() {
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [checkInTime, setCheckInTime] = useState<Date | null>(null);
  const [breakTime, setBreakTime] = useState<Date | null>(null);
  const [isOnBreak, setIsOnBreak] = useState(false);

  const handleCheckIn = () => {
    setIsCheckedIn(true);
    setCheckInTime(new Date());
  };

  const handleCheckOut = () => {
    setIsCheckedIn(false);
    setCheckInTime(null);
    setIsOnBreak(false);
    setBreakTime(null);
  };

  const handleBreak = () => {
    if (isOnBreak) {
      setIsOnBreak(false);
      setBreakTime(null);
    } else {
      setIsOnBreak(true);
      setBreakTime(new Date());
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      {/* Check In/Out Card */}
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center">
            <i className="ri-time-line text-xl text-blue-400"></i>
          </div>
          <h3 className="text-lg font-semibold text-white">Time Tracking</h3>
        </div>

        <div className="space-y-4">
          {/* Current Status */}
          <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
            <div>
              <p className="text-sm text-gray-400">Current Status</p>
              <p className="text-lg font-semibold text-white">
                {isOnBreak ? 'On Break' : isCheckedIn ? 'Checked In' : 'Checked Out'}
              </p>
            </div>
            <div className={`w-3 h-3 rounded-full ${
              isOnBreak ? 'bg-yellow-400' : isCheckedIn ? 'bg-green-400' : 'bg-red-400'
            }`}></div>
          </div>

          {/* Check In Time */}
          {checkInTime && (
            <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
              <div>
                <p className="text-sm text-gray-400">Check In Time</p>
                <p className="text-lg font-semibold text-white">
                  {checkInTime.toLocaleTimeString('en-US', { 
                    hour12: false,
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>
              <i className="ri-login-circle-line text-xl text-green-400"></i>
            </div>
          )}

          {/* Break Time */}
          {breakTime && (
            <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
              <div>
                <p className="text-sm text-gray-400">Break Started</p>
                <p className="text-lg font-semibold text-white">
                  {breakTime.toLocaleTimeString('en-US', { 
                    hour12: false,
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>
              <i className="ri-pause-circle-line text-xl text-yellow-400"></i>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-3 pt-4">
            {!isCheckedIn ? (
              <button
                onClick={handleCheckIn}
                className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium whitespace-nowrap"
              >
                <i className="ri-login-circle-line mr-2"></i>
                Check In
              </button>
            ) : (
              <div className="space-y-3">
                <button
                  onClick={handleBreak}
                  className={`w-full px-4 py-3 rounded-lg transition-colors font-medium whitespace-nowrap ${
                    isOnBreak 
                      ? 'bg-green-600 text-white hover:bg-green-700' 
                      : 'bg-yellow-600 text-white hover:bg-yellow-700'
                  }`}
                >
                  <i className={`${isOnBreak ? 'ri-play-circle-line' : 'ri-pause-circle-line'} mr-2`}></i>
                  {isOnBreak ? 'End Break' : 'Start Break'}
                </button>
                <button
                  onClick={handleCheckOut}
                  className="w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium whitespace-nowrap"
                >
                  <i className="ri-logout-circle-line mr-2"></i>
                  Check Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-purple-500/10 rounded-lg flex items-center justify-center">
            <i className="ri-bar-chart-box-line text-xl text-purple-400"></i>
          </div>
          <h3 className="text-lg font-semibold text-white">Today's Summary</h3>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
            <div>
              <p className="text-sm text-gray-400">Work Hours</p>
              <p className="text-lg font-semibold text-white">7.5 hrs</p>
            </div>
            <i className="ri-time-line text-xl text-blue-400"></i>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
            <div>
              <p className="text-sm text-gray-400">Break Time</p>
              <p className="text-lg font-semibold text-white">45 min</p>
            </div>
            <i className="ri-pause-circle-line text-xl text-yellow-400"></i>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
            <div>
              <p className="text-sm text-gray-400">Classes Handled</p>
              <p className="text-lg font-semibold text-white">4</p>
            </div>
            <i className="ri-group-line text-xl text-green-400"></i>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
            <div>
              <p className="text-sm text-gray-400">Members Assisted</p>
              <p className="text-lg font-semibold text-white">12</p>
            </div>
            <i className="ri-user-heart-line text-xl text-pink-400"></i>
          </div>
        </div>
      </div>
    </div>
  );
}
