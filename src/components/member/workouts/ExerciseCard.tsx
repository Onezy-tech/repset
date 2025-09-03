'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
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
  instructions: string[];
}

interface ExerciseCardProps {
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

export default function ExerciseCard({ exercise }: ExerciseCardProps) {
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);

  const difficultyColor = difficultyColors[exercise.difficulty as keyof typeof difficultyColors];
  const muscleColor = muscleGroupColors[exercise.muscleGroup as keyof typeof muscleGroupColors];

  return (
    <motion.div
      whileHover={{ 
        y: -8,
        transition: { duration: 0.3, ease: "easeOut" }
      }}
      className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl overflow-hidden hover:border-gray-700/50 transition-all duration-300 group cursor-pointer"
    >
      <Link href={`/gym/member/workouts/${exercise.id}`} className="block">
        {/* Image Container */}
        <div className="relative aspect-[4/3] overflow-hidden">
          <motion.div
            initial={{ scale: 1 }}
            whileHover={{ scale: 1.05 }}
            transition={{ duration: 0.4 }}
            className="w-full h-full"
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
          </motion.div>
          
          {/* Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          
          {/* Favorite Button */}
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={(e) => {
              e.preventDefault();
              setIsFavorited(!isFavorited);
            }}
            className="absolute top-3 right-3 w-8 h-8 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-black/70"
          >
            <motion.i
              className={`${isFavorited ? 'ri-heart-fill text-red-500' : 'ri-heart-line text-white'} text-sm`}
              animate={{ scale: isFavorited ? [1, 1.3, 1] : 1 }}
              transition={{ duration: 0.3 }}
            ></motion.i>
          </motion.button>

          {/* Difficulty Badge */}
          <div className={`absolute top-3 left-3 px-2 py-1 ${difficultyColor.bg} ${difficultyColor.border} border rounded-full backdrop-blur-sm`}>
            <span className={`text-xs font-medium ${difficultyColor.text}`}>
              {exercise.difficulty}
            </span>
          </div>

          {/* Quick Stats Overlay */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileHover={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute bottom-3 left-3 right-3 flex items-center justify-between"
          >
            <div className="flex items-center gap-2 px-2 py-1 bg-black/50 backdrop-blur-sm rounded-lg">
              <i className="ri-time-line text-blue-400 text-xs"></i>
              <span className="text-white text-xs font-medium">{exercise.duration}</span>
            </div>
            <div className="flex items-center gap-2 px-2 py-1 bg-black/50 backdrop-blur-sm rounded-lg">
              <i className="ri-fire-line text-orange-400 text-xs"></i>
              <span className="text-white text-xs font-medium">{exercise.calories} cal</span>
            </div>
          </motion.div>
        </div>

        {/* Content */}
        <div className="p-4">
          {/* Title & Muscle Group */}
          <div className="mb-3">
            <h3 className="text-white font-bold text-lg mb-1 group-hover:text-red-400 transition-colors duration-300 line-clamp-2">
              {exercise.name}
            </h3>
            <div className="flex items-center gap-2">
              <i className={`ri-body-scan-line ${muscleColor} text-sm`}></i>
              <span className={`text-sm font-medium ${muscleColor}`}>
                {exercise.muscleGroup}
              </span>
              <span className="text-gray-500 text-sm">•</span>
              <span className="text-gray-400 text-sm">{exercise.equipment}</span>
            </div>
          </div>

          {/* Target Muscles */}
          <div className="mb-4">
            <div className="flex flex-wrap gap-1">
              {exercise.targetMuscles.slice(0, 2).map((muscle, index) => (
                <span
                  key={index}
                  className="px-2 py-1 bg-gray-800/50 border border-gray-700/50 rounded-full text-xs text-gray-300"
                >
                  {muscle}
                </span>
              ))}
              {exercise.targetMuscles.length > 2 && (
                <span className="px-2 py-1 bg-gray-800/50 border border-gray-700/50 rounded-full text-xs text-gray-400">
                  +{exercise.targetMuscles.length - 2} more
                </span>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={(e) => e.preventDefault()}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 rounded-lg text-white text-sm font-medium transition-all duration-300"
            >
              <i className="ri-play-line text-sm"></i>
              Start Exercise
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05, rotate: 180 }}
              whileTap={{ scale: 0.95 }}
              onClick={(e) => e.preventDefault()}
              className="w-10 h-10 bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 rounded-lg flex items-center justify-center text-gray-400 hover:text-white transition-all duration-300"
            >
              <i className="ri-add-line text-sm"></i>
            </motion.button>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}