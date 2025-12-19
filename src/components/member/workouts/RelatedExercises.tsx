'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';

interface RelatedExercisesProps {
  currentExerciseId: number;
  muscleGroup: string;
}

const relatedExercises = [
  {
    id: 3,
    name: 'Smith Machine Narrow Row',
    muscleGroup: 'Back',
    difficulty: 'Beginner',
    calories: 55,
    image: 'https://readdy.ai/api/search-image?query=fitness%20enthusiast%20performing%20narrow%20row%20exercise%20on%20smith%20machine%20proper%20form%20demonstration%20dark%20gym%20atmosphere%20modern%20equipment%20professional%20lighting&width=300&height=200&seq=related-001&orientation=landscape'
  },
  {
    id: 4,
    name: 'Lever Reverse Grip Vertical Row',
    muscleGroup: 'Back',
    difficulty: 'Intermediate',
    calories: 50,
    image: 'https://readdy.ai/api/search-image?query=athletic%20person%20using%20lever%20machine%20for%20reverse%20grip%20vertical%20row%20exercise%20proper%20form%20demonstration%20dark%20modern%20gym%20environment%20professional%20equipment&width=300&height=200&seq=related-002&orientation=landscape'
  },
  {
    id: 7,
    name: 'Dumbbell One Arm Bent-Over Row',
    muscleGroup: 'Back',
    difficulty: 'Intermediate',
    calories: 45,
    image: 'https://readdy.ai/api/search-image?query=fitness%20person%20performing%20single%20arm%20dumbbell%20bent%20over%20row%20exercise%20proper%20form%20demonstration%20dark%20gym%20environment%20modern%20equipment%20professional%20lighting&width=300&height=200&seq=related-003&orientation=landscape'
  }
];

const difficultyColors = {
  Beginner: { bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/30' },
  Intermediate: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/30' },
  Advanced: { bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30' }
};

export default function RelatedExercises({ currentExerciseId, muscleGroup }: RelatedExercisesProps) {
  const filteredExercises = relatedExercises.filter(ex => ex.id !== currentExerciseId);

  return (
    <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-white font-bold text-xl flex items-center gap-2">
          <i className="ri-links-line text-blue-400"></i>
          Related Exercises
        </h3>
        <Link
          href="/gym/member/workouts"
          className="text-red-400 hover:text-red-300 text-sm font-medium transition-colors"
        >
          View All
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {filteredExercises.map((exercise, index) => {
          const difficultyColor = difficultyColors[exercise.difficulty as keyof typeof difficultyColors];
          
          return (
            <motion.div
              key={exercise.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ 
                y: -4,
                transition: { duration: 0.2 }
              }}
            >
              <Link
                href={`/gym/member/workouts/${exercise.id}`}
                className="block bg-gray-800/30 hover:bg-gray-800/50 border border-gray-700/50 hover:border-gray-600/50 rounded-lg overflow-hidden transition-all duration-300 group"
              >
                {/* Image */}
                <div className="relative aspect-[3/2] overflow-hidden">
                  <Image
                    src={exercise.image}
                    alt={exercise.name}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                  
                  {/* Difficulty Badge */}
                  <div className={`absolute top-2 left-2 px-2 py-1 ${difficultyColor.bg} ${difficultyColor.border} border rounded-full backdrop-blur-sm`}>
                    <span className={`text-xs font-medium ${difficultyColor.text}`}>
                      {exercise.difficulty}
                    </span>
                  </div>

                  {/* Calories */}
                  <div className="absolute bottom-2 right-2 flex items-center gap-1 px-2 py-1 bg-black/50 backdrop-blur-sm rounded-lg">
                    <i className="ri-fire-line text-orange-400 text-xs"></i>
                    <span className="text-white text-xs font-medium">{exercise.calories}</span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-4">
                  <h4 className="text-white font-semibold text-sm mb-2 line-clamp-2 group-hover:text-red-400 transition-colors duration-300">
                    {exercise.name}
                  </h4>
                  <div className="flex items-center gap-2">
                    <i className="ri-body-scan-line text-green-400 text-xs"></i>
                    <span className="text-green-400 text-xs font-medium">{exercise.muscleGroup}</span>
                  </div>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>

      {/* Suggestion Footer */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="mt-6 pt-4 border-t border-gray-800/50"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-gray-400 text-sm">
            <i className="ri-lightbulb-line text-yellow-400"></i>
            <span>Try these exercises to target similar muscle groups</span>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-2 px-3 py-1.5 bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 rounded-lg text-gray-300 hover:text-white text-sm font-medium transition-all duration-300"
          >
            <i className="ri-shuffle-line text-xs"></i>
            Shuffle
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}
