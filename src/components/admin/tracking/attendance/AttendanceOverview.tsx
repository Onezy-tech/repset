
'use client';

import { useState } from 'react';

export default function AttendanceOverview() {
  const [selectedTimeframe, setSelectedTimeframe] = useState('today');

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 bg-emerald-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-group-line text-emerald-400 text-xl"></i>
            </div>
            <span className="text-emerald-400 text-sm font-medium flex items-center">
              <i className="ri-arrow-up-line mr-1"></i>
              +12.5%
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-white">247</h3>
            <p className="text-slate-400 text-sm">Total Present</p>
          </div>
        </div>

        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-user-line text-blue-400 text-xl"></i>
            </div>
            <span className="text-emerald-400 text-sm font-medium flex items-center">
              <i className="ri-arrow-up-line mr-1"></i>
              +8.3%
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-white">189</h3>
            <p className="text-slate-400 text-sm">Members Present</p>
          </div>
        </div>

        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-shield-user-line text-purple-400 text-xl"></i>
            </div>
            <span className="text-emerald-400 text-sm font-medium flex items-center">
              <i className="ri-arrow-up-line mr-1"></i>
              +4.2%
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-white">58</h3>
            <p className="text-slate-400 text-sm">Staff Present</p>
          </div>
        </div>

        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 bg-orange-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-percent-line text-orange-400 text-xl"></i>
            </div>
            <span className="text-emerald-400 text-sm font-medium flex items-center">
              <i className="ri-arrow-up-line mr-1"></i>
              +2.1%
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-white">87.4%</h3>
            <p className="text-slate-400 text-sm">Attendance Rate</p>
          </div>
        </div>
      </div>

      {/* Enhanced Gym Status and Activity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Current Gym Status */}
        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Current Status</h3>
            <div className="flex items-center text-emerald-400 text-sm">
              <div className="w-2 h-2 bg-emerald-400 rounded-full mr-2"></div>
              Live Updates
            </div>
          </div>
          
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-white font-medium">FitMax Downtown</span>
                <span className="text-slate-400 text-sm">127/150 84.7%</span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-2">
                <div className="bg-emerald-500 h-2 rounded-full" style={{ width: '84.7%' }}></div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4">
              <div className="text-center">
                <div className="text-xl font-bold text-white">8:00 AM</div>
                <div className="text-slate-400 text-sm">Peak Hour</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-white">92</div>
                <div className="text-slate-400 text-sm">Daily Average</div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4">Quick Stats</h3>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center mr-3">
                  <i className="ri-time-line text-blue-400 text-sm"></i>
                </div>
                <span className="text-slate-300">Avg Session</span>
              </div>
              <span className="text-white font-medium">2h 15m</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center mr-3">
                  <i className="ri-fire-line text-purple-400 text-sm"></i>
                </div>
                <span className="text-slate-300">Peak Capacity</span>
              </div>
              <span className="text-white font-medium">92%</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-8 h-8 bg-emerald-500/20 rounded-lg flex items-center justify-center mr-3">
                  <i className="ri-trophy-line text-emerald-400 text-sm"></i>
                </div>
                <span className="text-slate-300">New Check-ins</span>
              </div>
              <span className="text-white font-medium">34</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-8 h-8 bg-orange-500/20 rounded-lg flex items-center justify-center mr-3">
                  <i className="ri-calendar-line text-orange-400 text-sm"></i>
                </div>
                <span className="text-slate-300">Active Classes</span>
              </div>
              <span className="text-white font-medium">6</span>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Recent Activity</h3>
            <button className="text-blue-400 text-sm hover:text-blue-300 transition-colors whitespace-nowrap">
              View All
            </button>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center mr-3">
                <i className="ri-user-line text-blue-400 text-sm"></i>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-white font-medium">Sarah Johnson</span>
                  <div className="w-2 h-2 bg-emerald-400 rounded-full"></div>
                </div>
                <div className="flex items-center text-slate-400 text-sm">
                  <span className="bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded text-xs mr-2">checked in</span>
                  <span>2 min ago</span>
                </div>
              </div>
            </div>

            <div className="flex items-center">
              <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center mr-3">
                <i className="ri-user-line text-blue-400 text-sm"></i>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-white font-medium">Mike Chen</span>
                  <div className="w-2 h-2 bg-orange-400 rounded-full"></div>
                </div>
                <div className="flex items-center text-slate-400 text-sm">
                  <span className="bg-orange-500/20 text-orange-400 px-2 py-0.5 rounded text-xs mr-2">checked out</span>
                  <span>5 min ago</span>
                </div>
              </div>
            </div>

            <div className="flex items-center">
              <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center mr-3">
                <i className="ri-shield-user-line text-purple-400 text-sm"></i>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-white font-medium">Lisa Rodriguez</span>
                  <div className="w-2 h-2 bg-emerald-400 rounded-full"></div>
                </div>
                <div className="flex items-center text-slate-400 text-sm">
                  <span className="bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded text-xs mr-2">checked in</span>
                  <span>8 min ago</span>
                </div>
              </div>
            </div>

            <div className="flex items-center">
              <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center mr-3">
                <i className="ri-user-line text-blue-400 text-sm"></i>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-white font-medium">David Kim</span>
                  <div className="w-2 h-2 bg-emerald-400 rounded-full"></div>
                </div>
                <div className="flex items-center text-slate-400 text-sm">
                  <span className="bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded text-xs mr-2">checked in</span>
                  <span>12 min ago</span>
                </div>
              </div>
            </div>

            <div className="flex items-center">
              <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center mr-3">
                <i className="ri-user-line text-blue-400 text-sm"></i>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-white font-medium">Emily Davis</span>
                  <div className="w-2 h-2 bg-orange-400 rounded-full"></div>
                </div>
                <div className="flex items-center text-slate-400 text-sm">
                  <span className="bg-orange-500/20 text-orange-400 px-2 py-0.5 rounded text-xs mr-2">checked out</span>
                  <span>15 min ago</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Additional Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-cyan-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-door-open-line text-cyan-400 text-lg"></i>
            </div>
            <span className="text-cyan-400 text-xs font-medium">ENTRY</span>
          </div>
          <div className="text-xl font-bold text-white mb-1">156</div>
          <div className="text-slate-400 text-sm">Today's Check-ins</div>
        </div>

        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-rose-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-door-close-line text-rose-400 text-lg"></i>
            </div>
            <span className="text-rose-400 text-xs font-medium">EXIT</span>
          </div>
          <div className="text-xl font-bold text-white mb-1">91</div>
          <div className="text-slate-400 text-sm">Today's Check-outs</div>
        </div>

        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-yellow-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-alarm-warning-line text-yellow-400 text-lg"></i>
            </div>
            <span className="text-yellow-400 text-xs font-medium">ALERT</span>
          </div>
          <div className="text-xl font-bold text-white mb-1">3</div>
          <div className="text-slate-400 text-sm">Capacity Warnings</div>
        </div>

        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-indigo-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-group-2-line text-indigo-400 text-lg"></i>
            </div>
            <span className="text-indigo-400 text-xs font-medium">CLASS</span>
          </div>
          <div className="text-xl font-bold text-white mb-1">127</div>
          <div className="text-slate-400 text-sm">Class Attendees</div>
        </div>
      </div>
    </div>
  );
}
