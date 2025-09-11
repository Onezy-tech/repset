
'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';

const todaySchedule = [
  {
    id: 1,
    time: "8:00 AM",
    title: "Morning Yoga",
    type: "Class",
    duration: "60 min",
    participants: 15,
    maxParticipants: 20,
    status: "upcoming",
    location: "Studio A"
  },
  {
    id: 2,
    time: "10:00 AM",
    title: "Personal Training - Sarah Wilson",
    type: "PT Session",
    duration: "45 min",
    participants: 1,
    maxParticipants: 1,
    status: "in-progress",
    location: "Training Room 2"
  },
  {
    id: 3,
    time: "2:00 PM",
    title: "HIIT Bootcamp",
    type: "Class",
    duration: "45 min",
    participants: 12,
    maxParticipants: 15,
    status: "upcoming",
    location: "Main Floor"
  },
  {
    id: 4,
    time: "4:00 PM",
    title: "Strength Training - Mike Johnson",
    type: "PT Session",
    duration: "60 min",
    participants: 1,
    maxParticipants: 1,
    status: "upcoming",
    location: "Weight Room"
  },
  {
    id: 5,
    time: "6:00 PM",
    title: "Evening Pilates",
    type: "Class",
    duration: "50 min",
    participants: 8,
    maxParticipants: 12,
    status: "upcoming",
    location: "Studio B"
  }
];

export default function TodaySchedule() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-white">Today's Schedule</h2>
          <p className="text-gray-400 text-sm" suppressHydrationWarning={true}>
            {new Date().toLocaleDateString('en-US', { 
              weekday: 'long', 
              month: 'long', 
              day: 'numeric' 
            })}
          </p>
        </div>
        <Link
          href="/staff/schedule"
          className="text-blue-400 hover:text-blue-300 text-sm font-medium flex items-center gap-1 hover:bg-blue-500/10 px-3 py-1.5 rounded-lg transition-all duration-200"
        >
          View Full Schedule
          <i className="ri-arrow-right-line"></i>
        </Link>
      </div>

      <div className="space-y-4">
        {todaySchedule.map((session, index) => (
          <motion.div
            key={session.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`p-4 rounded-lg border transition-all duration-200 hover:border-gray-600/50 ${
              session.status === 'in-progress' 
                ? 'bg-blue-500/10 border-blue-500/30' 
                : 'bg-gray-800/30 border-gray-700/50'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="text-center">
                  <div className="text-lg font-bold text-white">{session.time}</div>
                  <div className="text-xs text-gray-400">{session.duration}</div>
                </div>
                
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-white">{session.title}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      session.type === 'Class' 
                        ? 'bg-green-500/10 text-green-400' 
                        : 'bg-purple-500/10 text-purple-400'
                    }`}>
                      {session.type}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-400">
                    <span className="flex items-center gap-1">
                      <i className="ri-map-pin-line"></i>
                      {session.location}
                    </span>
                    <span className="flex items-center gap-1">
                      <i className="ri-group-line"></i>
                      {session.participants}/{session.maxParticipants}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {session.status === 'in-progress' ? (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-all duration-200 whitespace-nowrap"
                  >
                    End Session
                  </motion.button>
                ) : (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="px-4 py-2 bg-blue-500/20 text-blue-400 rounded-lg hover:bg-blue-500/30 transition-all duration-200 whitespace-nowrap"
                  >
                    Start Session
                  </motion.button>
                )}
                
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-700/50 rounded-lg transition-all duration-200"
                >
                  <i className="ri-more-2-line"></i>
                </motion.button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
