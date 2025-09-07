
'use client';


export default function QuickActions() {


  return (
    <>
      <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Today's Activity</h2>
          <i className="ri-flashlight-line text-red-400 text-lg"></i>
        </div>

        {/* Today's Stats */}
        <div className="mt-6 pt-6 border-t border-gray-800">
          {/* Streak Section */}
          <div className="mb-6 flex items-center justify-center">
            <div className="relative">
              {/* Glow effect */}
              <div className="absolute inset-0 bg-gradient-to-br from-orange-400 via-red-500 to-yellow-500 rounded-2xl blur-lg opacity-60 animate-pulse"></div>

              {/* Main streak card */}
              <div className="relative bg-gradient-to-br from-orange-500 via-red-500 to-red-600 p-6 rounded-2xl shadow-2xl border border-orange-400/30">
                <div className="text-center">
                  {/* Fire icon with glow */}
                  <div className="relative mb-3">
                    <i className="ri-fire-fill text-4xl text-white drop-shadow-lg filter"></i>
                    <div className="absolute inset-0 text-4xl">
                      <i className="ri-fire-fill text-yellow-300 opacity-50"></i>
                    </div>
                  </div>

                  {/* Streak number */}
                  <div className="text-3xl font-black text-white mb-1 drop-shadow-lg">5</div>

                  {/* Days label */}
                  <div className="text-sm font-bold text-orange-100 tracking-widest">DAYS STREAK</div>

                  {/* Sparkle effects */}
                  <div className="absolute top-2 right-2 text-yellow-300 opacity-70">
                    <i className="ri-sparkling-2-fill text-lg animate-pulse"></i>
                  </div>
                  <div className="absolute bottom-2 left-2 text-yellow-300 opacity-70">
                    <i className="ri-sparkling-2-fill text-sm animate-pulse" style={{ animationDelay: '0.5s' }}></i>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Activity Cards - Vertical Layout */}
          <div className="space-y-4">
            {/* Workout Time Card */}
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center border border-blue-500/20">
                    <i className="ri-time-line text-blue-400 text-lg"></i>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-white">2h 15m</div>
                    <div className="text-sm text-gray-400">Workout Time</div>
                  </div>
                </div>
                <div className="text-blue-400 text-sm">+15min from yesterday</div>
              </div>
            </div>

            {/* Calories Burned Card */}
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-green-500/10 rounded-lg flex items-center justify-center border border-green-500/20">
                    <i className="ri-fire-line text-green-400 text-lg"></i>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-white">420</div>
                    <div className="text-sm text-gray-400">Calories Burned</div>
                  </div>
                </div>
                <div className="text-green-400 text-sm">Target: 500</div>
              </div>
            </div>

            {/* Sets Completed Card */}
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-purple-500/10 rounded-lg flex items-center justify-center border border-purple-500/20">
                    <i className="ri-checkbox-multiple-line text-purple-400 text-lg"></i>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-white">24</div>
                    <div className="text-sm text-gray-400">Sets Completed</div>
                  </div>
                </div>
                <div className="text-purple-400 text-sm">6 exercises</div>
              </div>
            </div>

            {/* Personal Record Card */}
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-yellow-500/10 rounded-lg flex items-center justify-center border border-yellow-500/20">
                    <i className="ri-trophy-line text-yellow-400 text-lg"></i>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-white">NEW PR!</div>
                    <div className="text-sm text-gray-400">Bench Press: 185lbs</div>
                  </div>
                </div>
                <div className="text-yellow-400 text-sm">+10lbs</div>
              </div>
            </div>

            {/* Heart Rate Zone Card */}
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-red-500/10 rounded-lg flex items-center justify-center border border-red-500/20">
                    <i className="ri-heart-pulse-line text-red-400 text-lg"></i>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-white">156 BPM</div>
                    <div className="text-sm text-gray-400">Avg Heart Rate</div>
                  </div>
                </div>
                <div className="text-red-400 text-sm">Fat Burn Zone</div>
              </div>
            </div>

            {/* Water Intake Card */}
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-cyan-500/10 rounded-lg flex items-center justify-center border border-cyan-500/20">
                    <i className="ri-drop-line text-cyan-400 text-lg"></i>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-white">6 / 8</div>
                    <div className="text-sm text-gray-400">Glasses of Water</div>
                  </div>
                </div>
                <div className="text-cyan-400 text-sm">2 more to go!</div>
              </div>
            </div>
          </div>
        </div>

        {/* Motivation Quote */}
        <div className="mt-6 p-4 bg-gradient-to-r from-red-600/10 to-red-800/10 border border-red-600/20 rounded-lg">
          <div className="flex items-start space-x-3">
            <i className="ri-heart-pulse-line text-red-400 text-lg mt-1"></i>
            <div>
              <div className="text-sm text-white font-medium mb-1">
                "Success is what comes after you stop making excuses."
              </div>
              <div className="text-xs text-gray-400">Daily Motivation</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
