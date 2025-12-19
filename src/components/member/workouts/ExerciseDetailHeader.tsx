'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';

interface Exercise {
  id: number;
  name: string;
  muscleGroup: string;
  equipment: string;
  difficulty: string;
  duration: string;
  calories: number;
  targetMuscles: string[];
  secondaryMuscles: string[];
  image: string;
}

interface ExerciseDetailHeaderProps {
  exercise: Exercise;
}

const difficultyColors = {
  Beginner: { bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/30' },
  Intermediate: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/30' },
  Advanced: { bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30' }
};

const muscleGroupColors = {
  Chest: 'text-blue-400',
  Back: 'text-green-400',
  Shoulders: 'text-purple-400',
  Arms: 'text-orange-400',
  Legs: 'text-yellow-400',
  Core: 'text-pink-400',
  Cardio: 'text-red-400'
};

export default function ExerciseDetailHeader({ exercise }: ExerciseDetailHeaderProps) {
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);

  const difficultyColor = difficultyColors[exercise.difficulty as keyof typeof difficultyColors];
  const muscleColor = muscleGroupColors[exercise.muscleGroup as keyof typeof muscleGroupColors];

  return (
    <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 p-8">
        {/* Image Section */}
        <div className="relative">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="relative aspect-[4/3] rounded-xl overflow-hidden bg-gray-800/50"
          >
            <Image
              src={exercise.image}
              alt={exercise.name}
              fill
              className={`object-cover transition-all duration-500 ${
                isImageLoaded ? 'opacity-100 blur-0' : 'opacity-0 blur-sm'
              }`}
              onLoad={() => setIsImageLoaded(true)}
            />
            
            {/* Image Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
            
            {/* Favorite Button */}
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => setIsFavorited(!isFavorited)}
              className="absolute top-4 right-4 w-10 h-10 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-black/70 transition-all duration-300"
            >
              <motion.i
                className={`${isFavorited ? 'ri-heart-fill text-red-500' : 'ri-heart-line text-white'} text-lg`}
                animate={{ scale: isFavorited ? [1, 1.3, 1] : 1 }}
                transition={{ duration: 0.3 }}
              ></motion.i>
            </motion.button>

            {/* Quick Stats Overlay */}
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
              <div className="flex items-center gap-2 px-3 py-2 bg-black/50 backdrop-blur-sm rounded-lg">
                <i className="ri-time-line text-blue-400"></i>
                <span className="text-white font-medium">{exercise.duration}</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-2 bg-black/50 backdrop-blur-sm rounded-lg">
                <i className="ri-fire-line text-orange-400"></i>
                <span className="text-white font-medium">{exercise.calories} cal</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Content Section */}
        <div className="flex flex-col justify-center space-y-6">
          {/* Title & Basic Info */}
          <div>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-3xl font-bold text-white mb-3"
            >
              {exercise.name}
            </motion.h1>
            
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex items-center gap-4 mb-4"
            >
              <div className="flex items-center gap-2">
                <i className={`ri-body-scan-line ${muscleColor}`}></i>
                <span className={`font-medium ${muscleColor}`}>{exercise.muscleGroup}</span>
              </div>
              <span className="text-gray-500">•</span>
              <div className="flex items-center gap-2">
                <i className="ri-tools-line text-gray-400"></i>
                <span className="text-gray-300">{exercise.equipment}</span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <div className={`inline-flex items-center gap-2 px-3 py-2 ${difficultyColor.bg} ${difficultyColor.border} border rounded-full`}>
                <i className="ri-bar-chart-line text-sm"></i>
                <span className={`text-sm font-medium ${difficultyColor.text}`}>
                  {exercise.difficulty}
                </span>
              </div>
            </motion.div>
          </div>

          {/* Target Muscles */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <h3 className="text-white font-semibold mb-3">Primary Muscles</h3>
            <div className="flex flex-wrap gap-2 mb-4">
              {exercise.targetMuscles.map((muscle, index) => (
                <motion.span
                  key={index}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.6 + index * 0.1 }}
                  className="px-3 py-2 bg-red-600/20 border border-red-600/30 rounded-lg text-red-400 text-sm font-medium"
                >
                  {muscle}
                </motion.span>
              ))}
            </div>
            
            {exercise.secondaryMuscles.length > 0 && (
              <>
                <h4 className="text-gray-400 font-medium mb-2 text-sm">Secondary Muscles</h4>
                <div className="flex flex-wrap gap-2">
                  {exercise.secondaryMuscles.map((muscle, index) => (
                    <motion.span
                      key={index}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.8 + index * 0.1 }}
                      className="px-3 py-1 bg-gray-800/50 border border-gray-700/50 rounded-lg text-gray-300 text-sm"
                    >
                      {muscle}
                    </motion.span>
                  ))}
                </div>
              </>
            )}
          </motion.div>

          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
            className="flex items-center gap-3"
          >
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 rounded-lg text-white font-medium transition-all duration-300 shadow-lg hover:shadow-red-500/25"
            >
              <i className="ri-play-line"></i>
              Start Exercise
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-2 px-6 py-3 bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 rounded-lg text-gray-300 hover:text-white font-medium transition-all duration-300"
            >
              <i className="ri-share-line"></i>
              Share
            </motion.button>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
