'use client';

import { useState } from 'react';

export default function TodayClasses() {
  const [selectedClass, setSelectedClass] = useState<string | null>(null);

  const todayClasses = [
    {
      id: '1',
      name: 'Morning Yoga',
      instructor: 'Sarah Johnson',
      time: '07:00 AM',
      duration: '60 min',
      capacity: 20,
      enrolled: 18,
      status: 'upcoming',
      room: 'Studio A',
      equipment: ['Yoga Mats', 'Blocks', 'Straps']
    },
    {
      id: '2',
      name: 'HIIT Training',
      instructor: 'Mike Davis',
      time: '09:00 AM',
      duration: '45 min',
      capacity: 15,
      enrolled: 15,
      status: 'ongoing',
      room: 'Fitness Floor',
      equipment: ['Kettlebells', 'Battle Ropes', 'Medicine Balls']
    },
    {
      id: '3',
      name: 'Pilates Core',
      instructor: 'Emma Wilson',
      time: '11:00 AM',
      duration: '50 min',
      capacity: 12,
      enrolled: 10,
      status: 'upcoming',
      room: 'Studio B',
      equipment: ['Pilates Balls', 'Resistance Bands']
    },
    {
      id: '4',
      name: 'Spin Class',
      instructor: 'John Martinez',
      time: '06:00 PM',
      duration: '45 min',
      capacity: 25,
      enrolled: 22,
      status: 'upcoming',
      room: 'Cycling Studio',
      equipment: ['Spin Bikes', 'Towels', 'Water Bottles']
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'upcoming': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'ongoing': return 'bg-green-500/10 text-green-400 border-green-500/20';
      case 'completed': return 'bg-gray-500/10 text-gray-400 border-gray-500/20';
      default: return 'bg-gray-500/10 text-gray-400 border-gray-500/20';
    }
  };

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800/50 rounded-xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-white">Today's Classes</h2>
        <div className="text-sm text-gray-400">
          {new Date().toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}
        </div>
      </div>

      <div className="space-y-4">
        {todayClasses.map((classItem) => (
          <div
            key={classItem.id}
            className="bg-gray-800/30 border border-gray-700/50 rounded-lg p-4 hover:border-red-500/30 transition-all cursor-pointer"
            onClick={() => setSelectedClass(selectedClass === classItem.id ? null : classItem.id)}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex flex-col">
                  <h3 className="font-semibold text-white">{classItem.name}</h3>
                  <p className="text-sm text-gray-400">with {classItem.instructor}</p>
                </div>
                <div className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(classItem.status)}`}>
                  {classItem.status.charAt(0).toUpperCase() + classItem.status.slice(1)}
                </div>
              </div>
              
              <div className="flex items-center gap-6 text-sm text-gray-400">
                <div className="text-center">
                  <div className="text-white font-medium">{classItem.time}</div>
                  <div>{classItem.duration}</div>
                </div>
                <div className="text-center">
                  <div className="text-white font-medium">{classItem.enrolled}/{classItem.capacity}</div>
                  <div>Members</div>
                </div>
                <div className="text-center">
                  <div className="text-white font-medium">{classItem.room}</div>
                  <div>Location</div>
                </div>
                <button className="text-gray-400 hover:text-white transition-colors">
                  <i className={`ri-arrow-${selectedClass === classItem.id ? 'up' : 'down'}-s-line w-5 h-5 flex items-center justify-center`}></i>
                </button>
              </div>
            </div>

            {selectedClass === classItem.id && (
              <div className="mt-4 pt-4 border-t border-gray-700/50">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <h4 className="text-sm font-medium text-white mb-2">Equipment Needed</h4>
                    <div className="flex flex-wrap gap-2">
                      {classItem.equipment.map((item, idx) => (
                        <span key={idx} className="px-2 py-1 bg-gray-700/50 text-gray-300 text-xs rounded-md">
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium text-white mb-2">Attendance Rate</h4>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-700/50 rounded-full h-2">
                        <div 
                          className="bg-red-500 rounded-full h-2 transition-all"
                          style={{ width: `${(classItem.enrolled / classItem.capacity) * 100}%` }}
                        ></div>
                      </div>
                      <span className="text-sm text-gray-400">
                        {Math.round((classItem.enrolled / classItem.capacity) * 100)}%
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <button className="flex-1 bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap">
                      Start Class
                    </button>
                    <button className="px-3 py-2 bg-gray-700/50 hover:bg-gray-600/50 text-gray-300 rounded-lg text-sm transition-colors">
                      <i className="ri-more-line w-4 h-4 flex items-center justify-center"></i>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
