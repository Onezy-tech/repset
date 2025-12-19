'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Exercise {
  name: string;
  sets: string;
  reps: string;
  restTime: string;
}

interface ExerciseTimerProps {
  exercise: Exercise;
  isActive: boolean;
  onToggle: (active: boolean) => void;
}

export default function ExerciseTimer({ exercise, isActive, onToggle }: ExerciseTimerProps) {
  const [currentSet, setCurrentSet] = useState(1);
  const [timeRemaining, setTimeRemaining] = useState(90); // Default 90 seconds
  const [timerMode, setTimerMode] = useState<'rest' | 'work' | 'prepare'>('prepare');
  const [isRunning, setIsRunning] = useState(false);

  const maxSets = parseInt(exercise.sets.split('-')[1] || exercise.sets) || 4;
  const restSeconds = 90; // Parse from exercise.restTime if needed

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isRunning && timeRemaining > 0) {
      interval = setInterval(() => {
        setTimeRemaining(time => time - 1);
      }, 1000);
    } else if (timeRemaining === 0) {
      handleTimerComplete();
    }

    return () => clearInterval(interval);
  }, [isRunning, timeRemaining]);

  const handleTimerComplete = () => {
    setIsRunning(false);
    
    if (timerMode === 'work') {
      if (currentSet < maxSets) {
        setTimerMode('rest');
        setTimeRemaining(restSeconds);
        setIsRunning(true);
      } else {
        setTimerMode('prepare');
        setTimeRemaining(30);
      }
    } else if (timerMode === 'rest') {
      setCurrentSet(prev => prev + 1);
      setTimerMode('work');
      setTimeRemaining(180); // 3 minutes work time
    }
  };

  const startTimer = () => {
    setIsRunning(true);
    onToggle(true);
    if (timerMode === 'prepare') {
      setTimerMode('work');
      setTimeRemaining(180);
    }
  };

  const pauseTimer = () => {
    setIsRunning(false);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setCurrentSet(1);
    setTimerMode('prepare');
    setTimeRemaining(30);
    onToggle(false);
  };

  const nextSet = () => {
    if (currentSet < maxSets) {
      setCurrentSet(prev => prev + 1);
      setTimerMode('work');
      setTimeRemaining(180);
      setIsRunning(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getTimerColor = () => {
    switch (timerMode) {
      case 'work': return 'text-green-400';
      case 'rest': return 'text-blue-400';
      case 'prepare': return 'text-yellow-400';
      default: return 'text-white';
    }
  };

  const getProgressColor = () => {
    switch (timerMode) {
      case 'work': return 'from-green-500 to-green-600';
      case 'rest': return 'from-blue-500 to-blue-600';
      case 'prepare': return 'from-yellow-500 to-yellow-600';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  return (
    <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* Timer Display */}
        <div className="flex flex-col items-center justify-center">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="relative"
          >
            {/* Circular Progress */}
            <div className="relative w-64 h-64">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                {/* Background circle */}
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  stroke="currentColor"
                  strokeWidth="2"
                  fill="transparent"
                  className="text-gray-800"
                />
                {/* Progress circle */}
                <motion.circle
                  cx="50"
                  cy="50"
                  r="45"
                  stroke="currentColor"
                  strokeWidth="3"
                  fill="transparent"
                  className={getTimerColor()}
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ 
                    pathLength: timerMode === 'work' ? 1 - (timeRemaining / 180) :
                               timerMode === 'rest' ? 1 - (timeRemaining / restSeconds) :
                               1 - (timeRemaining / 30)
                  }}
                  transition={{ duration: 0.5 }}
                  style={{
                    strokeDasharray: '283',
                    strokeDashoffset: '283'
                  }}
                />
              </svg>
              
              {/* Timer Content */}
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <motion.div
                  key={timeRemaining}
                  initial={{ scale: 1.2, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`text-4xl font-bold ${getTimerColor()}`}
                >
                  {formatTime(timeRemaining)}
                </motion.div>
                
                <motion.div
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="text-lg font-medium text-gray-400 capitalize mt-2"
                >
                  {timerMode}
                </motion.div>
                
                {/* Set Counter */}
                <div className="mt-4 flex items-center gap-2">
                  <span className="text-gray-400 text-sm">Set</span>
                  <span className="text-white font-bold text-lg">{currentSet}</span>
                  <span className="text-gray-400 text-sm">of {maxSets}</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Timer Controls */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex items-center gap-4 mt-8"
          >
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={isRunning ? pauseTimer : startTimer}
              className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all duration-300 ${
                isRunning
                  ? 'bg-red-600 hover:bg-red-500 text-white'
                  : 'bg-green-600 hover:bg-green-500 text-white'
              }`}
            >
              <i className={`${isRunning ? 'ri-pause-line' : 'ri-play-line'} text-lg`}></i>
              {isRunning ? 'Pause' : 'Start'}
            </motion.button>
            
            <motion.button
              whileHover={{ scale: 1.05, rotate: 360 }}
              whileTap={{ scale: 0.95 }}
              onClick={resetTimer}
              className="p-3 bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 rounded-lg text-gray-300 hover:text-white transition-all duration-300"
            >
              <i className="ri-refresh-line text-lg"></i>
            </motion.button>
            
            {timerMode === 'work' && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={nextSet}
                className="flex items-center gap-2 px-4 py-3 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-600/30 rounded-lg text-blue-400 hover:text-blue-300 font-medium transition-all duration-300"
              >
                <i className="ri-skip-forward-line"></i>
                Next Set
              </motion.button>
            )}
          </motion.div>
        </div>

        {/* Workout Progress & Info */}
        <div className="space-y-6">
          <h3 className="text-white font-bold text-xl mb-6 flex items-center gap-2">
            <i className="ri-time-line text-blue-400"></i>
            Workout Progress
          </h3>

          {/* Set Progress */}
          <div className="space-y-4">
            {Array.from({ length: maxSets }, (_, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`flex items-center gap-4 p-4 rounded-lg border transition-all duration-300 ${
                  index + 1 === currentSet
                    ? 'bg-red-600/20 border-red-600/30'
                    : index + 1 < currentSet
                    ? 'bg-green-600/20 border-green-600/30'
                    : 'bg-gray-800/30 border-gray-700/50'
                }`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                  index + 1 === currentSet
                    ? 'bg-red-600/30 text-red-400'
                    : index + 1 < currentSet
                    ? 'bg-green-600/30 text-green-400'
                    : 'bg-gray-700/50 text-gray-400'
                }`}>
                  {index + 1 < currentSet ? (
                    <i className="ri-check-line"></i>
                  ) : (
                    index + 1
                  )}
                </div>
                
                <div className="flex-1">
                  <div className="text-white font-medium">Set {index + 1}</div>
                  <div className="text-gray-400 text-sm">{exercise.reps} reps</div>
                </div>
                
                {index + 1 === currentSet && (
                  <motion.div
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                    className="text-red-400 text-sm font-medium"
                  >
                    Active
                  </motion.div>
                )}
              </motion.div>
            ))}
          </div>

          {/* Workout Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="bg-gradient-to-r from-purple-600/10 to-purple-800/10 border border-purple-600/20 rounded-lg p-4"
          >
            <h4 className="text-purple-400 font-semibold mb-3">Session Stats</h4>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-400">Total Time</span>
                <span className="text-white font-medium">12:45</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Sets Completed</span>
                <span className="text-white font-medium">{currentSet - 1}/{maxSets}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Estimated Calories</span>
                <span className="text-white font-medium">45 cal</span>
              </div>
            </div>
          </motion.div>

          {/* Motivational Messages */}
          <AnimatePresence mode="wait">
            {timerMode === 'work' && (
              <motion.div
                key="work-message"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="bg-gradient-to-r from-green-600/10 to-green-800/10 border border-green-600/20 rounded-lg p-4 text-center"
              >
                <i className="ri-flashlight-line text-green-400 text-2xl mb-2"></i>
                <p className="text-green-400 font-medium">Push through! You've got this!</p>
              </motion.div>
            )}
            
            {timerMode === 'rest' && (
              <motion.div
                key="rest-message"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="bg-gradient-to-r from-blue-600/10 to-blue-800/10 border border-blue-600/20 rounded-lg p-4 text-center"
              >
                <i className="ri-moon-line text-blue-400 text-2xl mb-2"></i>
                <p className="text-blue-400 font-medium">Take a breather. Recovery is key!</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
