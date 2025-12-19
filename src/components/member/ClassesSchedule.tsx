'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';

export default function ClassesSchedule() {
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'calendar'

  const classes = [
    {
      id: '1',
      title: 'HIIT Training',
      instructor: {
        name: 'Sarah Johnson',
        avatar: 'https://readdy.ai/api/search-image?query=professional%20female%20fitness%20instructor%20trainer%20portrait%20confident%20expression%20athletic%20wear%20gym%20background&width=400&height=400&seq=instructor-001&orientation=squarish'
      },
      time: '6:00 PM - 7:00 PM',
      date: 'Today',
      capacity: { current: 12, max: 15 },
      status: 'ACTIVE',
      registered: true,
      difficulty: 'High',
      category: 'Cardio'
    },
    {
      id: '2',
      title: 'Yoga Flow',
      instructor: {
        name: 'Mike Chen',
        avatar: 'https://readdy.ai/api/search-image?query=professional%20male%20yoga%20instructor%20peaceful%20meditation%20pose%20zen%20background%20fitness%20studio&width=400&height=400&seq=instructor-002&orientation=squarish'
      },
      time: '7:30 PM - 8:30 PM',
      date: 'Today',
      capacity: { current: 8, max: 12 },
      status: 'ACTIVE',
      registered: false,
      difficulty: 'Medium',
      category: 'Flexibility'
    },
    {
      id: '3',
      title: 'Strength Training',
      instructor: {
        name: 'David Wilson',
        avatar: 'https://readdy.ai/api/search-image?query=professional%20male%20strength%20trainer%20muscular%20instructor%20weightlifting%20gym%20equipment%20background&width=400&height=400&seq=instructor-003&orientation=squarish'
      },
      time: '9:00 AM - 10:00 AM',
      date: 'Tomorrow',
      capacity: { current: 6, max: 10 },
      status: 'ACTIVE',
      registered: false,
      difficulty: 'High',
      category: 'Strength'
    },
    {
      id: '4',
      title: 'Morning Pilates',
      instructor: {
        name: 'Emma Davis',
        avatar: 'https://readdy.ai/api/search-image?query=professional%20female%20pilates%20instructor%20elegant%20pose%20studio%20environment%20natural%20lighting&width=400&height=400&seq=instructor-004&orientation=squarish'
      },
      time: '7:00 AM - 8:00 AM',
      date: 'Tomorrow',
      capacity: { current: 15, max: 15 },
      status: 'FULL',
      registered: false,
      difficulty: 'Low',
      category: 'Flexibility'
    }
  ];

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Low':
        return 'text-green-400 bg-green-400/10';
      case 'Medium':
        return 'text-yellow-400 bg-yellow-400/10';
      case 'High':
        return 'text-red-400 bg-red-400/10';
      default:
        return 'text-gray-400 bg-gray-400/10';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Cardio':
        return 'text-orange-400 bg-orange-400/10';
      case 'Strength':
        return 'text-blue-400 bg-blue-400/10';
      case 'Flexibility':
        return 'text-purple-400 bg-purple-400/10';
      default:
        return 'text-gray-400 bg-gray-400/10';
    }
  };

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white">Classes & Schedule</h2>
        <div className="flex items-center space-x-3">
          <div className="flex bg-gray-800/50 rounded-lg p-1">
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1 rounded text-sm transition-colors ${
                viewMode === 'list'
                  ? 'bg-red-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <i className="ri-list-unordered mr-1"></i>
              List
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-3 py-1 rounded text-sm transition-colors ${
                viewMode === 'calendar'
                  ? 'bg-red-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <i className="ri-calendar-line mr-1"></i>
              Calendar
            </button>
          </div>
          <button className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg transition-colors">
            <i className="ri-add-line mr-2"></i>
            Browse Classes
          </button>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="space-y-4">
          {classes.map((classItem) => (
            <motion.div
              key={classItem.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gray-800/30 rounded-lg p-4 hover:bg-gray-800/50 transition-colors"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-start space-x-4">
                  <img
                    src={classItem.instructor.avatar}
                    alt={classItem.instructor.name}
                    className="w-12 h-12 rounded-full object-cover ring-2 ring-gray-700"
                  />
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-1">
                      <h3 className="text-white font-semibold text-lg">{classItem.title}</h3>
                      <div className={`px-2 py-1 rounded-full text-xs font-medium ${getDifficultyColor(classItem.difficulty)}`}>
                        {classItem.difficulty}
                      </div>
                      <div className={`px-2 py-1 rounded-full text-xs font-medium ${getCategoryColor(classItem.category)}`}>
                        {classItem.category}
                      </div>
                    </div>
                    <p className="text-gray-400 text-sm mb-2">
                      with {classItem.instructor.name}
                    </p>
                    <div className="flex items-center space-x-4 text-sm text-gray-300">
                      <div className="flex items-center space-x-1">
                        <i className="ri-calendar-line text-gray-400"></i>
                        <span>{classItem.date}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <i className="ri-time-line text-gray-400"></i>
                        <span>{classItem.time}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <i className="ri-group-line text-gray-400"></i>
                        <span>{classItem.capacity.current}/{classItem.capacity.max}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  {classItem.registered && (
                    <div className="px-3 py-1 bg-green-400/10 text-green-400 rounded-full text-xs font-medium">
                      Registered
                    </div>
                  )}
                  {classItem.status === 'FULL' && (
                    <div className="px-3 py-1 bg-red-400/10 text-red-400 rounded-full text-xs font-medium">
                      Full
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-full bg-gray-700 rounded-full h-2 max-w-xs">
                    <div 
                      className="bg-gradient-to-r from-red-600 to-red-500 h-2 rounded-full"
                      style={{ width: `${(classItem.capacity.current / classItem.capacity.max) * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-xs text-gray-400">
                    {Math.round((classItem.capacity.current / classItem.capacity.max) * 100)}% full
                  </span>
                </div>

                <div className="flex space-x-2">
                  {classItem.registered ? (
                    <button className="px-4 py-2 bg-red-600/20 text-red-400 hover:bg-red-600/30 rounded-lg text-sm transition-colors">
                      Cancel
                    </button>
                  ) : classItem.status === 'FULL' ? (
                    <button className="px-4 py-2 bg-gray-600 text-gray-400 rounded-lg text-sm cursor-not-allowed" disabled>
                      Join Waitlist
                    </button>
                  ) : (
                    <button className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm transition-colors">
                      Register
                    </button>
                  )}
                  <button className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg text-sm transition-colors">
                    Details
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="bg-gray-800/30 rounded-lg p-6">
          <div className="text-center py-12">
            <i className="ri-calendar-line text-gray-600 text-6xl mb-4"></i>
            <h3 className="text-lg font-semibold text-gray-400 mb-2">Calendar View</h3>
            <p className="text-gray-500 mb-4">Interactive calendar coming soon</p>
            <button 
              onClick={() => setViewMode('list')}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
            >
              View as List
            </button>
          </div>
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-gray-800">
        <div className="text-center">
          <div className="text-2xl font-bold text-white">4</div>
          <div className="text-xs text-gray-400">Available Today</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-green-400">1</div>
          <div className="text-xs text-gray-400">Registered</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-orange-400">12</div>
          <div className="text-xs text-gray-400">This Week</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-blue-400">34</div>
          <div className="text-xs text-gray-400">Total Attended</div>
        </div>
      </div>
    </div>
  );
}
