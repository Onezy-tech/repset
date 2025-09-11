
'use client';

import React, { useState } from 'react';

export default function AttendanceHistory() {
  const [selectedPeriod, setSelectedPeriod] = useState('week');

  const attendanceData = [
    {
      date: '2024-01-15',
      day: 'Monday',
      checkIn: '09:00',
      checkOut: '17:30',
      breakTime: '1.0',
      totalHours: '7.5',
      status: 'Present',
      classes: 4,
      members: 15
    },
    {
      date: '2024-01-16',
      day: 'Tuesday',
      checkIn: '08:45',
      checkOut: '17:15',
      breakTime: '0.5',
      totalHours: '8.0',
      status: 'Present',
      classes: 5,
      members: 18
    },
    {
      date: '2024-01-17',
      day: 'Wednesday',
      checkIn: '09:15',
      checkOut: '17:45',
      breakTime: '1.5',
      totalHours: '7.0',
      status: 'Present',
      classes: 3,
      members: 12
    },
    {
      date: '2024-01-18',
      day: 'Thursday',
      checkIn: '-',
      checkOut: '-',
      breakTime: '-',
      totalHours: '0',
      status: 'Sick Leave',
      classes: 0,
      members: 0
    },
    {
      date: '2024-01-19',
      day: 'Friday',
      checkIn: '09:00',
      checkOut: '18:00',
      breakTime: '1.0',
      totalHours: '8.0',
      status: 'Present',
      classes: 6,
      members: 22
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Present':
        return 'bg-green-500/10 text-green-400 border-green-500/20';
      case 'Sick Leave':
        return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
      case 'Absent':
        return 'bg-red-500/10 text-red-400 border-red-500/20';
      default:
        return 'bg-gray-500/10 text-gray-400 border-gray-500/20';
    }
  };

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-500/10 rounded-lg flex items-center justify-center">
            <i className="ri-history-line text-xl text-indigo-400"></i>
          </div>
          <h3 className="text-lg font-semibold text-white">Attendance History</h3>
        </div>

        <div className="flex gap-2">
          {['week', 'month', 'quarter'].map((period) => (
            <button
              key={period}
              onClick={() => setSelectedPeriod(period)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                selectedPeriod === period
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
              }`}
            >
              {period.charAt(0).toUpperCase() + period.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-800">
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Date</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Day</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Check In</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Check Out</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Break</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Total Hours</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Classes</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Members</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Status</th>
            </tr>
          </thead>
          <tbody>
            {attendanceData.map((record, index) => (
              <tr key={index} className="border-b border-gray-800/50 hover:bg-gray-800/20">
                <td className="py-4 px-2 text-sm text-white font-medium">
                  {new Date(record.date).toLocaleDateString('en-US', { 
                    month: 'short', 
                    day: 'numeric' 
                  })}
                </td>
                <td className="py-4 px-2 text-sm text-gray-300">{record.day}</td>
                <td className="py-4 px-2 text-sm text-gray-300">{record.checkIn}</td>
                <td className="py-4 px-2 text-sm text-gray-300">{record.checkOut}</td>
                <td className="py-4 px-2 text-sm text-gray-300">{record.breakTime}h</td>
                <td className="py-4 px-2 text-sm text-white font-medium">{record.totalHours}h</td>
                <td className="py-4 px-2 text-sm text-gray-300">{record.classes}</td>
                <td className="py-4 px-2 text-sm text-gray-300">{record.members}</td>
                <td className="py-4 px-2">
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(record.status)}`}>
                    {record.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="lg:hidden space-y-4">
        {attendanceData.map((record, index) => (
          <div key={index} className="bg-gray-800/30 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white font-medium">
                  {new Date(record.date).toLocaleDateString('en-US', { 
                    month: 'short', 
                    day: 'numeric' 
                  })} - {record.day}
                </p>
              </div>
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(record.status)}`}>
                {record.status}
              </span>
            </div>
            
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-400">Check In</p>
                <p className="text-white">{record.checkIn}</p>
              </div>
              <div>
                <p className="text-gray-400">Check Out</p>
                <p className="text-white">{record.checkOut}</p>
              </div>
              <div>
                <p className="text-gray-400">Total Hours</p>
                <p className="text-white font-medium">{record.totalHours}h</p>
              </div>
              <div>
                <p className="text-gray-400">Break Time</p>
                <p className="text-white">{record.breakTime}h</p>
              </div>
              <div>
                <p className="text-gray-400">Classes</p>
                <p className="text-white">{record.classes}</p>
              </div>
              <div>
                <p className="text-gray-400">Members</p>
                <p className="text-white">{record.members}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
