'use client';

import { motion } from 'framer-motion';

interface Exercise {
  targetMuscles: string[];
  secondaryMuscles: string[];
  muscleGroup: string;
}

interface MuscleVisualizationProps {
  exercise: Exercise;
}

export default function MuscleVisualization({ exercise }: MuscleVisualizationProps) {
  const muscleData = [
    {
      category: 'Primary Muscles',
      muscles: exercise.targetMuscles,
      color: 'red',
      icon: 'ri-focus-3-line'
    },
    {
      category: 'Secondary Muscles',
      muscles: exercise.secondaryMuscles,
      color: 'blue',
      icon: 'ri-focus-2-line'
    }
  ];

  const colorClasses = {
    red: {
      bg: 'from-red-600/10 to-red-800/10',
      border: 'border-red-600/20',
      text: 'text-red-400',
      muscleBg: 'bg-red-600/20',
      muscleBorder: 'border-red-600/30'
    },
    blue: {
      bg: 'from-blue-600/10 to-blue-800/10',
      border: 'border-blue-600/20',
      text: 'text-blue-400',
      muscleBg: 'bg-blue-600/20',
      muscleBorder: 'border-blue-600/30'
    }
  };

  return (
    <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* Muscle Groups Info */}
        <div className="space-y-6">
          <h3 className="text-white font-bold text-xl mb-6 flex items-center gap-2">
            <i className="ri-body-scan-line text-green-400"></i>
            Muscle Activation
          </h3>

          {muscleData.map((group, groupIndex) => {
            const colors = colorClasses[group.color as keyof typeof colorClasses];
            
            return (
              <motion.div
                key={group.category}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: groupIndex * 0.3 }}
                className={`bg-gradient-to-r ${colors.bg} border ${colors.border} rounded-xl p-6`}
              >
                <div className="flex items-center gap-3 mb-4">
                  <i className={`${group.icon} ${colors.text} text-xl`}></i>
                  <h4 className={`font-bold text-lg ${colors.text}`}>
                    {group.category}
                  </h4>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {group.muscles.map((muscle, index) => (
                    <motion.div
                      key={muscle}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: groupIndex * 0.3 + index * 0.1 }}
                      whileHover={{ scale: 1.05 }}
                      className={`p-3 ${colors.muscleBg} border ${colors.muscleBorder} rounded-lg hover:shadow-lg transition-all duration-300 cursor-pointer group`}
                    >
                      <div className="flex items-center gap-2">
                        <motion.div
                          whileHover={{ rotate: 360 }}
                          transition={{ duration: 0.6 }}
                          className={`w-2 h-2 ${colors.muscleBg} rounded-full flex-shrink-0`}
                        />
                        <span className={`font-medium text-sm ${colors.text} group-hover:text-opacity-90`}>
                          {muscle}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            );
          })}

          {/* Muscle Group Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
            className="bg-gradient-to-r from-purple-600/10 to-purple-800/10 border border-purple-600/20 rounded-xl p-6"
          >
            <h4 className="text-purple-400 font-bold text-lg mb-4 flex items-center gap-2">
              <i className="ri-bar-chart-box-line"></i>
              Activation Summary
            </h4>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-300">Primary Focus</span>
                <span className="text-white font-medium">{exercise.muscleGroup}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-300">Total Muscles</span>
                <span className="text-white font-medium">
                  {exercise.targetMuscles.length + exercise.secondaryMuscles.length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-300">Primary Activation</span>
                <span className="text-red-400 font-medium">{exercise.targetMuscles.length} muscles</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-300">Secondary Support</span>
                <span className="text-blue-400 font-medium">{exercise.secondaryMuscles.length} muscles</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Body Visualization */}
        <div className="flex flex-col items-center justify-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5, duration: 0.8 }}
            className="relative"
          >
            {/* Body Outline */}
            <div className="relative w-64 h-80 bg-gradient-to-b from-gray-800/30 to-gray-900/30 rounded-t-full rounded-b-3xl border-2 border-gray-700/50 flex items-center justify-center">
              {/* Animated Muscle Highlights */}
              <motion.div
                animate={{ 
                  scale: [1, 1.1, 1],
                  opacity: [0.6, 0.9, 0.6]
                }}
                transition={{ 
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="absolute inset-4 bg-gradient-to-b from-red-500/20 to-red-600/20 rounded-t-full rounded-b-3xl border border-red-500/30"
              />
              
              {/* Body Icon */}
              <motion.i
                animate={{ 
                  y: [0, -5, 0]
                }}
                transition={{ 
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="ri-user-heart-line text-6xl text-gray-400"
              ></motion.i>
              
              {/* Muscle Group Indicators */}
              <div className="absolute inset-0">
                {/* Primary muscle indicators */}
                {exercise.targetMuscles.map((_, index) => (
                  <motion.div
                    key={`primary-${index}`}
                    className="absolute w-3 h-3 bg-red-500/60 rounded-full"
                    style={{
                      top: `${20 + index * 15}%`,
                      left: `${30 + (index % 2) * 40}%`
                    }}
                    animate={{ 
                      scale: [1, 1.5, 1],
                      opacity: [0.6, 1, 0.6]
                    }}
                    transition={{ 
                      duration: 1.5,
                      repeat: Infinity,
                      delay: index * 0.2
                    }}
                  />
                ))}
                
                {/* Secondary muscle indicators */}
                {exercise.secondaryMuscles.map((_, index) => (
                  <motion.div
                    key={`secondary-${index}`}
                    className="absolute w-2 h-2 bg-blue-500/60 rounded-full"
                    style={{
                      top: `${60 + index * 10}%`,
                      left: `${25 + (index % 3) * 25}%`
                    }}
                    animate={{ 
                      scale: [1, 1.3, 1],
                      opacity: [0.4, 0.8, 0.4]
                    }}
                    transition={{ 
                      duration: 2,
                      repeat: Infinity,
                      delay: index * 0.3
                    }}
                  />
                ))}
              </div>
            </div>
            
            {/* Legend */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2 }}
              className="mt-6 flex items-center gap-6"
            >
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-red-500/60 rounded-full"></div>
                <span className="text-red-400 text-sm font-medium">Primary</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-500/60 rounded-full"></div>
                <span className="text-blue-400 text-sm font-medium">Secondary</span>
              </div>
            </motion.div>
          </motion.div>

          {/* Exercise Effectiveness */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.5 }}
            className="mt-8 w-full max-w-sm"
          >
            <h4 className="text-white font-semibold mb-3 text-center">Exercise Effectiveness</h4>
            <div className="bg-gray-800/30 rounded-full h-2 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: '85%' }}
                transition={{ delay: 1.8, duration: 1.5 }}
                className="h-full bg-gradient-to-r from-red-500 to-red-600 rounded-full"
              />
            </div>
            <div className="flex justify-between mt-2">
              <span className="text-gray-400 text-xs">Muscle Activation</span>
              <span className="text-white text-xs font-medium">85%</span>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
