'use client';

import { useExerciseFavorite } from '@/hooks/useFavorites';
import { ExternalExercise } from '@/types/workout';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { memo, useCallback, useState } from 'react';

interface ExerciseCardProps {
  exercise: ExternalExercise;
  gymId?: string;
}

const bodyPartColors = {
  chest: 'text-blue-400',
  back: 'text-green-400',
  shoulders: 'text-purple-400',
  'upper arms': 'text-orange-400',
  'lower arms': 'text-orange-300',
  'upper legs': 'text-yellow-400',
  'lower legs': 'text-yellow-300',
  waist: 'text-pink-400',
  cardio: 'text-red-400',
  neck: 'text-indigo-400'
};

// Memoized component for better performance
const ExerciseCard = memo(function ExerciseCard({ exercise, gymId }: ExerciseCardProps) {
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  // Use the favorites hook with tRPC integration
  const {
    isFavorite,
    toggleFavorite,
    isLoading: isFavoriteLoading,
    error: favoriteError
  } = useExerciseFavorite(exercise.id);

  // Memoized handlers to prevent unnecessary re-renders
  const handleImageLoad = useCallback(() => {
    setIsImageLoaded(true);
    setImageError(false);
  }, []);

  const handleImageError = useCallback(() => {
    setImageError(true);
    setIsImageLoaded(true);
  }, []);

  const handleFavoriteToggle = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite();
  }, [toggleFavorite]);

  const bodyPartColor = bodyPartColors[exercise.bodyPart.toLowerCase() as keyof typeof bodyPartColors] || 'text-gray-400';

  return (
    <motion.div
      whileHover={{
        y: -8,
        transition: { duration: 0.3, ease: "easeOut" }
      }}
      className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl overflow-hidden hover:border-gray-700/50 transition-all duration-300 group cursor-pointer"
    >
      <Link href={`/${gymId}/member/me/workouts/${exercise.id}`} className="block">
        {/* Image Container */}
        <div className="relative aspect-[4/3] overflow-hidden bg-gray-800/30">
          <motion.div
            initial={{ scale: 1 }}
            whileHover={{ scale: 1.05 }}
            transition={{ duration: 0.4 }}
            className="relative w-full h-full"
          >
            {!imageError ? (
              <Image
                src={exercise.gifUrl}
                alt={`${exercise.name} exercise demonstration`}
                fill
                className={`object-cover transition-all duration-500 ${isImageLoaded ? 'opacity-100 blur-0' : 'opacity-0 blur-sm'
                  }`}
                onLoad={handleImageLoad}
                onError={handleImageError}
                loading="lazy"
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                placeholder="blur"
                blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-800/50">
                <div className="text-center">
                  <i className="ri-image-line text-4xl text-gray-500 mb-2"></i>
                  <p className="text-gray-500 text-sm">Image unavailable</p>
                </div>
              </div>
            )}
          </motion.div>

          {/* Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

          {/* Favorite Button */}
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={handleFavoriteToggle}
            disabled={isFavoriteLoading}
            className={`absolute top-3 right-3 w-8 h-8 backdrop-blur-sm rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 ${isFavoriteLoading
              ? 'bg-gray-600/50 cursor-not-allowed'
              : 'bg-black/50 hover:bg-black/70'
              }`}
          >
            {isFavoriteLoading ? (
              <i className="ri-loader-4-line text-white text-sm animate-spin"></i>
            ) : (
              <motion.i
                className={`${isFavorite ? 'ri-heart-fill text-red-500' : 'ri-heart-line text-white'} text-sm`}
                animate={{ scale: isFavorite ? [1, 1.3, 1] : 1 }}
                transition={{ duration: 0.3 }}
              ></motion.i>
            )}
          </motion.button>

          {/* Equipment Badge */}
          <div className="absolute top-3 left-3 px-2 py-1 bg-gray-900/70 border border-gray-700/50 rounded-full backdrop-blur-sm">
            <span className="text-xs font-medium text-gray-300">
              {exercise.equipment}
            </span>
          </div>

          {/* Target Muscle Overlay */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileHover={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute bottom-3 left-3 right-3"
          >
            <div className="flex items-center gap-2 px-2 py-1 bg-black/50 backdrop-blur-sm rounded-lg">
              <i className={`ri-focus-3-line ${bodyPartColor} text-xs`}></i>
              <span className="text-white text-xs font-medium capitalize">{exercise.target}</span>
            </div>
          </motion.div>
        </div>

        {/* Content */}
        <div className="p-4">
          {/* Title & Body Part */}
          <div className="mb-3">
            <h3 className="text-white font-bold text-lg mb-1 group-hover:text-red-400 transition-colors duration-300 line-clamp-2">
              {exercise.name}
            </h3>
            <div className="flex items-center gap-2">
              <i className={`ri-body-scan-line ${bodyPartColor} text-sm`}></i>
              <span className={`text-sm font-medium ${bodyPartColor} capitalize`}>
                {exercise.bodyPart}
              </span>
              <span className="text-gray-500 text-sm">•</span>
              <span className="text-gray-400 text-sm capitalize">{exercise.equipment}</span>
            </div>
          </div>

          {/* Secondary Muscles */}
          <div className="mb-4">
            <div className="flex flex-wrap gap-1">
              {exercise.secondaryMuscles.slice(0, 2).map((muscle, index) => (
                <span
                  key={index}
                  className="px-2 py-1 bg-gray-800/50 border border-gray-700/50 rounded-full text-xs text-gray-300 capitalize"
                >
                  {muscle}
                </span>
              ))}
              {exercise.secondaryMuscles.length > 2 && (
                <span className="px-2 py-1 bg-gray-800/50 border border-gray-700/50 rounded-full text-xs text-gray-400">
                  +{exercise.secondaryMuscles.length - 2} more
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
              View Details
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05, rotate: 180 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleFavoriteToggle}
              disabled={isFavoriteLoading}
              className={`w-10 h-10 border border-gray-700/50 rounded-lg flex items-center justify-center transition-all duration-300 ${isFavorite
                ? 'bg-red-600/20 text-red-400 hover:bg-red-600/30'
                : 'bg-gray-800/50 hover:bg-gray-700/50 text-gray-400 hover:text-white'
                } ${isFavoriteLoading ? 'cursor-not-allowed opacity-50' : ''}`}
            >
              {isFavoriteLoading ? (
                <i className="ri-loader-4-line text-sm animate-spin"></i>
              ) : isFavorite ? (
                <i className="ri-heart-fill text-sm"></i>
              ) : (
                <i className="ri-heart-line text-sm"></i>
              )}
            </motion.button>
          </div>

          {/* Error Display */}
          {favoriteError && (
            <div className="mt-2 text-xs text-red-400 text-center">
              Failed to update favorite
            </div>
          )}
        </div>
      </Link>
    </motion.div>
  );
});

export default ExerciseCard;
