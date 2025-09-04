'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';

interface GymClassesProps {
  gymId: string;
}

interface GymClass {
  id: string;
  name: string;
  instructor: string;
  instructorAvatar: string;
  date: string;
  time: string;
  duration: number;
  capacity: number;
  enrolled: number;
  description: string;
  type: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  status: 'scheduled' | 'ongoing' | 'completed' | 'cancelled';
  equipment: string[];
}

export default function GymClasses({ gymId }: GymClassesProps) {
  const [filterType, setFilterType] = useState('all');
  const [timeFilter, setTimeFilter] = useState('upcoming');

  // Mock data - would come from API based on gymId
  const gymClasses: GymClass[] = [
    {
      id: '1',
      name: 'High-Intensity Interval Training',
      instructor: 'Mike Rodriguez',
      instructorAvatar: 'https://readdy.ai/api/search-image?query=Professional%20male%20fitness%20instructor%20portrait%2C%20HIIT%20trainer%2C%20athletic%20coach%20professional%20photo&width=150&height=150&seq=instructor-1&orientation=squarish',
      date: '2024-01-22',
      time: '07:00',
      duration: 45,
      capacity: 20,
      enrolled: 18,
      description: 'High-intensity workout combining cardio and strength training',
      type: 'HIIT',
      difficulty: 'Advanced',
      status: 'scheduled',
      equipment: ['Kettlebells', 'Medicine Balls', 'Battle Ropes']
    },
    {
      id: '2',
      name: 'Morning Yoga Flow',
      instructor: 'Sarah Williams',
      instructorAvatar: 'https://readdy.ai/api/search-image?query=Professional%20female%20yoga%20instructor%20portrait%2C%20serene%20yoga%20teacher%2C%20mindfulness%20coach%20professional%20photo&width=150&height=150&seq=instructor-2&orientation=squarish',
      date: '2024-01-22',
      time: '08:30',
      duration: 60,
      capacity: 15,
      enrolled: 12,
      description: 'Gentle yoga flow to start your day with mindfulness and flexibility',
      type: 'Yoga',
      difficulty: 'Beginner',
      status: 'scheduled',
      equipment: ['Yoga Mats', 'Blocks', 'Straps']
    },
    {
      id: '3',
      name: 'Strength & Conditioning',
      instructor: 'David Kim',
      instructorAvatar: 'https://readdy.ai/api/search-image?query=Professional%20male%20strength%20trainer%20portrait%2C%20weightlifting%20coach%2C%20athletic%20fitness%20instructor&width=150&height=150&seq=instructor-3&orientation=squarish',
      date: '2024-01-22',
      time: '18:00',
      duration: 50,
      capacity: 12,
      enrolled: 10,
      description: 'Build strength and power with compound movements and conditioning',
      type: 'Strength',
      difficulty: 'Intermediate',
      status: 'scheduled',
      equipment: ['Barbells', 'Dumbbells', 'Resistance Bands']
    },
    {
      id: '4',
      name: 'Dance Cardio',
      instructor: 'Lisa Martinez',
      instructorAvatar: 'https://readdy.ai/api/search-image?query=Professional%20female%20dance%20instructor%20portrait%2C%20energetic%20fitness%20coach%2C%20dance%20cardio%20teacher%20professional%20photo&width=150&height=150&seq=instructor-4&orientation=squarish',
      date: '2024-01-21',
      time: '19:30',
      duration: 45,
      capacity: 25,
      enrolled: 22,
      description: 'Fun and energetic dance-based cardio workout',
      type: 'Dance',
      difficulty: 'Beginner',
      status: 'completed',
      equipment: ['Sound System', 'Mirrors']
    },
    {
      id: '5',
      name: 'Pilates Core Focus',
      instructor: 'Emma Thompson',
      instructorAvatar: 'https://readdy.ai/api/search-image?query=Professional%20female%20pilates%20instructor%20portrait%2C%20core%20training%20specialist%2C%20mindful%20movement%20coach&width=150&height=150&seq=instructor-5&orientation=squarish',
      date: '2024-01-23',
      time: '12:00',
      duration: 55,
      capacity: 16,
      enrolled: 14,
      description: 'Targeted pilates session focusing on core strength and stability',
      type: 'Pilates',
      difficulty: 'Intermediate',
      status: 'scheduled',
      equipment: ['Pilates Mats', 'Reformers', 'Magic Circles']
    },
    {
      id: '6',
      name: 'Boxing Fundamentals',
      instructor: 'Carlos Rivera',
      instructorAvatar: 'https://readdy.ai/api/search-image?query=Professional%20male%20boxing%20instructor%20portrait%2C%20martial%20arts%20trainer%2C%20fitness%20boxing%20coach%20professional%20photo&width=150&height=150&seq=instructor-6&orientation=squarish',
      date: '2024-01-24',
      time: '17:00',
      duration: 60,
      capacity: 18,
      enrolled: 15,
      description: 'Learn boxing techniques while getting an intense cardio workout',
      type: 'Boxing',
      difficulty: 'Beginner',
      status: 'scheduled',
      equipment: ['Boxing Gloves', 'Heavy Bags', 'Hand Wraps']
    }
  ];

  const classTypes = Array.from(new Set(gymClasses.map(cls => cls.type)));

  const filteredClasses = gymClasses.filter(cls => {
    const matchesType = filterType === 'all' || cls.type === filterType;
    const now = new Date();
    const classDate = new Date(`${cls.date}T${cls.time}`);
    
    let matchesTime = true;
    if (timeFilter === 'upcoming') {
      matchesTime = classDate > now;
    } else if (timeFilter === 'past') {
      matchesTime = classDate < now;
    } else if (timeFilter === 'today') {
      const today = new Date().toISOString().split('T')[0];
      matchesTime = cls.date === today;
    }
    
    return matchesType && matchesTime;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'ongoing': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'completed': return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      case 'cancelled': return 'bg-red-500/20 text-red-400 border-red-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Beginner': return 'text-green-400';
      case 'Intermediate': return 'text-yellow-400';
      case 'Advanced': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timeString: string) => {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours || "0");
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const getCapacityStatus = (enrolled: number, capacity: number) => {
    const percentage = (enrolled / capacity) * 100;
    if (percentage >= 90) return { color: 'text-red-400', status: 'Nearly Full' };
    if (percentage >= 70) return { color: 'text-yellow-400', status: 'Filling Up' };
    return { color: 'text-green-400', status: 'Available' };
  };

  const totalClasses = gymClasses.length;
  const upcomingClasses = gymClasses.filter(cls => new Date(`${cls.date}T${cls.time}`) > new Date()).length;
  const totalEnrollments = gymClasses.reduce((sum, cls) => sum + cls.enrolled, 0);
  const averageCapacity = Math.round((totalEnrollments / gymClasses.reduce((sum, cls) => sum + cls.capacity, 0)) * 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-500/20 rounded-lg flex items-center justify-center">
            <i className="ri-calendar-event-line text-indigo-400"></i>
          </div>
          <div>
            <h3 className="text-xl font-bold text-white">Classes & Schedule</h3>
            <p className="text-gray-400 text-sm">{filteredClasses.length} of {totalClasses} classes</p>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
          {/* Time Filter */}
          <select
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
            className="px-4 py-2 pr-8 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm"
          >
            <option value="upcoming">Upcoming</option>
            <option value="today">Today</option>
            <option value="past">Past</option>
            <option value="all">All Time</option>
          </select>
          {/* Type Filter */}
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-4 py-2 pr-8 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm"
          >
            <option value="all">All Types</option>
            {classTypes.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 text-sm whitespace-nowrap"
          >
            <i className="ri-add-line mr-2"></i>
            Schedule Class
          </motion.button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-gray-800/30 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-calendar-line text-blue-400 text-sm"></i>
            </div>
            <div>
              <div className="text-white font-bold">{upcomingClasses}</div>
              <div className="text-gray-400 text-xs">Upcoming</div>
            </div>
          </div>
        </div>
        <div className="bg-gray-800/30 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-group-line text-green-400 text-sm"></i>
            </div>
            <div>
              <div className="text-white font-bold">{totalEnrollments}</div>
              <div className="text-gray-400 text-xs">Total Enrollments</div>
            </div>
          </div>
        </div>
        <div className="bg-gray-800/30 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-pie-chart-line text-purple-400 text-sm"></i>
            </div>
            <div>
              <div className="text-white font-bold">{averageCapacity}%</div>
              <div className="text-gray-400 text-xs">Avg Capacity</div>
            </div>
          </div>
        </div>
        <div className="bg-gray-800/30 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-orange-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-trophy-line text-orange-400 text-sm"></i>
            </div>
            <div>
              <div className="text-white font-bold">{classTypes.length}</div>
              <div className="text-gray-400 text-xs">Class Types</div>
            </div>
          </div>
        </div>
      </div>

      {/* Classes Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredClasses.map((cls, index) => {
          const capacityStatus = getCapacityStatus(cls.enrolled, cls.capacity);
          return (
            <motion.div
              key={cls.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-gray-800/30 rounded-2xl p-5 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200 group"
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="text-white font-bold">{cls.name}</h4>
                    <div className={`px-2 py-0.5 rounded-full border text-xs font-medium ${getStatusColor(cls.status)}`}>
                      {cls.status}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-400 mb-2">
                    <div className="flex items-center gap-1">
                      <i className="ri-calendar-line"></i>
                      <span>{formatDate(cls.date)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <i className="ri-time-line"></i>
                      <span>{formatTime(cls.time)} ({cls.duration}min)</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-sm font-medium ${getDifficultyColor(cls.difficulty)}`}>
                      {cls.difficulty}
                    </span>
                    <span className="text-gray-400 text-sm">•</span>
                    <span className="text-gray-400 text-sm">{cls.type}</span>
                  </div>
                </div>
                <button className="opacity-0 group-hover:opacity-100 w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white bg-gray-700/50 hover:bg-gray-700 rounded-lg transition-all duration-200">
                  <i className="ri-more-line"></i>
                </button>
              </div>

              {/* Instructor */}
              <div className="flex items-center gap-3 mb-4">
                <img
                  src={cls.instructorAvatar}
                  alt={cls.instructor}
                  className="w-10 h-10 rounded-lg object-cover"
                />
                <div>
                  <div className="text-white font-medium text-sm">{cls.instructor}</div>
                  <div className="text-gray-400 text-xs">Instructor</div>
                </div>
              </div>

              {/* Description */}
              <p className="text-gray-300 text-sm mb-4 leading-relaxed">{cls.description}</p>

              {/* Capacity */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-gray-400 text-sm">Capacity</span>
                  <span className={`text-sm font-medium ${capacityStatus.color}`}>
                    {capacityStatus.status}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 bg-gray-700/50 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all duration-300 ${
                        (cls.enrolled / cls.capacity) >= 0.9 ? 'bg-red-400' :
                        (cls.enrolled / cls.capacity) >= 0.7 ? 'bg-yellow-400' : 'bg-green-400'
                      }`}
                      style={{ width: `${Math.min((cls.enrolled / cls.capacity) * 100, 100)}%` }}
                    ></div>
                  </div>
                  <span className="text-white text-sm font-medium">{cls.enrolled}/{cls.capacity}</span>
                </div>
              </div>

              {/* Equipment */}
              <div className="mb-4">
                <div className="text-gray-400 text-xs mb-2">Equipment Needed</div>
                <div className="flex flex-wrap gap-1">
                  {cls.equipment.slice(0, 3).map((equipment, equipIndex) => (
                    <span
                      key={equipIndex}
                      className="px-2 py-1 bg-gray-700/50 text-gray-300 rounded-full text-xs"
                    >
                      {equipment}
                    </span>
                  ))}
                  {cls.equipment.length > 3 && (
                    <span className="px-2 py-1 bg-gray-700/50 text-gray-400 rounded-full text-xs">
                      +{cls.equipment.length - 3}
                    </span>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex-1 py-2 bg-gray-700/50 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 text-sm font-medium"
                >
                  <i className="ri-eye-line mr-1"></i>
                  View Details
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex-1 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-lg transition-all duration-200 text-sm font-medium"
                >
                  <i className="ri-edit-line mr-1"></i>
                  Edit Class
                </motion.button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* No Results */}
      {filteredClasses.length === 0 && (
        <div className="text-center py-12">
          <i className="ri-calendar-event-line text-4xl text-gray-600 mb-4"></i>
          <h3 className="text-white font-bold mb-2">No Classes Found</h3>
          <p className="text-gray-400 mb-4">No classes match your current filters.</p>
          <button
            onClick={() => {
              setFilterType('all');
              setTimeFilter('upcoming');
            }}
            className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-all duration-200"
          >
            Clear Filters
          </button>
        </div>
      )}
    </motion.div>
  );
}