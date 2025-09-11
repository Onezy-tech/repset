
'use client';

import { useState } from 'react';


type Goal = {
  title: string;
  target: number;
  current: number;
  status: string;
};

type Feedback = {
  type: string;
  comment: string;
};

type PeriodData = {
  rating: number;
  period: string;
  goals: Goal[];
  feedback: Feedback[];
};

type PerformanceData = {
  [key: string]: PeriodData;
};

export default function PerformanceReview() {
  const [selectedPeriod, setSelectedPeriod] = useState<string>('current');

  const performanceData: PerformanceData = {
    current: {
      rating: 4.8,
      period: 'Q4 2024',
      goals: [
        { title: 'Member Satisfaction', target: 4.5, current: 4.8, status: 'exceeded' },
        { title: 'Class Attendance', target: 85, current: 92, status: 'exceeded' },
        { title: 'Training Sessions', target: 120, current: 118, status: 'on-track' },
        { title: 'Professional Development', target: 3, current: 2, status: 'behind' }
      ],
      feedback: [
        {
          type: 'strength',
          comment: 'Excellent member engagement and communication skills'
        },
        {
          type: 'improvement',
          comment: 'Could improve punctuality for morning sessions'
        },
        {
          type: 'achievement',
          comment: 'Successfully completed advanced fitness certification'
        }
      ]
    }
    // Future periods (previous, yearly) could be added here
  };

  // Gracefully handle missing period data
  const periodData: PeriodData = performanceData[selectedPeriod] ?? performanceData.current!;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'exceeded':
        return 'text-green-400';
      case 'on-track':
        return 'text-blue-400';
      case 'behind':
        return 'text-orange-400';
      default:
        return 'text-gray-400';
    }
  };

  const getStatusBg = (status: string) => {
    switch (status) {
      case 'exceeded':
        return 'bg-green-500/10 border-green-500/20';
      case 'on-track':
        return 'bg-blue-500/10 border-blue-500/20';
      case 'behind':
        return 'bg-orange-500/10 border-orange-500/20';
      default:
        return 'bg-gray-500/10 border-gray-500/20';
    }
  };

  const getFeedbackIcon = (type: string) => {
    switch (type) {
      case 'strength':
        return 'ri-thumb-up-fill';
      case 'improvement':
        return 'ri-lightbulb-fill';
      case 'achievement':
        return 'ri-trophy-fill';
      default:
        return 'ri-information-fill';
    }
  };

  const getFeedbackColor = (type: string) => {
    switch (type) {
      case 'strength':
        return 'text-green-400';
      case 'improvement':
        return 'text-orange-400';
      case 'achievement':
        return 'text-yellow-400';
      default:
        return 'text-blue-400';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white mb-1">Performance Review</h2>
          <p className="text-gray-400 text-sm">Track your performance goals and feedback</p>
        </div>
        <select
          value={selectedPeriod}
          onChange={(e) => setSelectedPeriod(e.target.value)}
          className="bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 pr-8"
        >
          <option value="current">Current Quarter</option>
          <option value="previous">Previous Quarter</option>
          <option value="yearly">Annual Review</option>
        </select>
      </div>

      {/* Overall Rating */}
      <div className="bg-gray-800/30 backdrop-blur border border-gray-700/50 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-white">Overall Performance</h3>
          <span className="text-2xl font-bold text-green-400">{periodData.rating}</span>
        </div>
        <div className="flex items-center space-x-2 mb-3">
          {[1, 2, 3, 4, 5].map((star) => (
            <div
              key={star}
              className={`w-8 h-8 flex items-center justify-center rounded-full ${star <= periodData.rating ? 'text-yellow-400' : 'text-gray-600'
                }`}
            >
              <i className="ri-star-fill text-lg"></i>
            </div>
          ))}
          <span className="text-gray-400 text-sm ml-2">({periodData.period})</span>
        </div>
        <div className="bg-gray-700/30 rounded-full h-2 mb-2">
          <div
            className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${(periodData.rating / 5) * 100}%` }}
          ></div>
        </div>
        <p className="text-sm text-gray-400">Exceeding expectations in most areas</p>
      </div>

      {/* Goals Progress */}
      <div className="bg-gray-800/30 backdrop-blur border border-gray-700/50 rounded-xl p-6">
        <h3 className="text-lg font-medium text-white mb-4">Goal Progress</h3>
        <div className="space-y-4">
          {periodData.goals.map((goal: Goal, index: number) => (
            <div key={index} className={`border rounded-lg p-4 ${getStatusBg(goal.status)}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-white font-medium">{goal.title}</span>
                <span className={`text-sm font-medium ${getStatusColor(goal.status)}`}>
                  {goal.status === 'exceeded'
                    ? 'Exceeded'
                    : goal.status === 'on-track'
                      ? 'On Track'
                      : 'Behind'}
                </span>
              </div>
              <div className="flex items-center space-x-4 text-sm">
                <span className="text-gray-400">Target: {goal.target}</span>
                <span className="text-white">Current: {goal.current}</span>
              </div>
              <div className="mt-2 bg-gray-700/30 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all duration-300 ${goal.status === 'exceeded'
                    ? 'bg-green-500'
                    : goal.status === 'on-track'
                      ? 'bg-blue-500'
                      : 'bg-orange-500'
                    }`}
                  style={{ width: `${Math.min((goal.current / goal.target) * 100, 100)}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Feedback */}
      <div className="bg-gray-800/30 backdrop-blur border border-gray-700/50 rounded-xl p-6">
        <h3 className="text-lg font-medium text:white mb-4">Feedback & Comments</h3>
        <div className="space-y-4">
          {periodData.feedback.map((item: Feedback, index: number) => (
            <div key={index} className="flex items-start space-x-3 p-4 bg-gray-700/20 rounded-lg">
              <div className={`w-8 h-8 flex items-center justify-center rounded-full bg-gray-800 ${getFeedbackColor(item.type)}`}>
                <i className={`${getFeedbackIcon(item.type)} text-sm`}></i>
              </div>
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-1">
                  <span className={`text-sm font-medium capitalize ${getFeedbackColor(item.type)}`}>
                    {item.type}
                  </span>
                </div>
                <p className="text-gray-300 text-sm">{item.comment}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Action Items */}
      <div className="bg-gray-800/30 backdrop-blur border border-gray-700/50 rounded-xl p-6">
        <h3 className="text-lg font-medium text-white mb-4">Action Items</h3>
        <div className="space-y-3">
          <div className="flex items-center space-x-3 p-3 bg-gray-700/20 rounded-lg">
            <div className="w-6 h-6 flex items-center justify-center rounded border-2 border-blue-500">
              <i className="ri-check-line text-blue-400 text-sm"></i>
            </div>
            <span className="text-gray-300 text-sm">Complete advanced nutrition certification</span>
          </div>
          <div className="flex items-center space-x-3 p-3 bg-gray-700/20 rounded-lg">
            <div className="w-6 h-6 flex items-center justify-center rounded border-2 border-gray-600"></div>
            <span className="text-gray-300 text-sm">Improve morning session punctuality</span>
          </div>
          <div className="flex items-center space-x-3 p-3 bg-gray-700/20 rounded-lg">
            <div className="w-6 h-6 flex items-center justify-center rounded border-2 border-gray-600"></div>
            <span className="text-gray-300 text-sm">Attend leadership development workshop</span>
          </div>
        </div>
      </div>

      {/* Next Review */}
      <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-xl p-6">
        <div className="flex items-center space-x-3 mb-3">
          <div className="w-10 h-10 flex items-center justify-center rounded-full bg-blue-500/20 text-blue-400">
            <i className="ri-calendar-check-fill text-lg"></i>
          </div>
          <div>
            <h3 className="text-white font-medium">Next Review Date</h3>
            <p className="text-gray-400 text-sm">March 31, 2025</p>
          </div>
        </div>
        <p className="text-gray-300 text-sm">
          Your next quarterly review is scheduled. Keep up the great work and focus on your action
          items.
        </p>
      </div>
    </div>
  );
}
