'use client';

import { api } from '@/trpc';
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';

interface WorkoutFiltersProps {
  onFilter: (filters: any) => void;
  onReset: () => void;
  totalExercises: number;
  searchQuery: string;
  selectedMuscle: string;
  selectedEquipment: string;
  selectedDifficulty: string;
  gymId: string;
}

export default function WorkoutFilters({
  onFilter,
  onReset,
  totalExercises,
  searchQuery,
  selectedMuscle,
  selectedEquipment,
  selectedDifficulty,
  gymId
}: WorkoutFiltersProps) {
  const [search, setSearch] = useState(searchQuery);
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  // Fetch dynamic filter options from tRPC
  const filterOptions = api.workout.exercises.getFilterOptions.useQuery({ gymId }, {
    staleTime: 60 * 60 * 1000, // 1 hour - filter options are stable
    cacheTime: 2 * 60 * 60 * 1000, // 2 hours - keep in cache longer
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    retry: 1,
    retryDelay: 2000,
  });

  // Prepare filter options with 'All' option and fallbacks
  const muscleGroups = ['All', ...(filterOptions.data?.muscles || [])];
  const equipmentTypes = ['All', ...(filterOptions.data?.equipment || [])];
  const difficultyLevels = ['All', ...(filterOptions.data?.difficulties || [])];

  // Loading and error states for filter options
  const isLoadingFilters = filterOptions.isLoading;
  const hasFilterError = filterOptions.error;

  // Fallback filter options if API fails
  const fallbackMuscles = ['All', 'Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core'];
  const fallbackEquipment = ['All', 'Barbell', 'Dumbbell', 'Machine', 'Cable', 'Bodyweight'];
  const fallbackDifficulties = ['All', 'BEGINNER', 'INTERMEDIATE', 'ADVANCED'];

  // Use fallback options if there's an error or no data
  const finalMuscleGroups = hasFilterError || muscleGroups.length === 1 ? fallbackMuscles : muscleGroups;
  const finalEquipmentTypes = hasFilterError || equipmentTypes.length === 1 ? fallbackEquipment : equipmentTypes;
  const finalDifficultyLevels = hasFilterError || difficultyLevels.length === 1 ? fallbackDifficulties : difficultyLevels;

  const handleFilterChange = (type: string, value: string) => {
    const filters = {
      search,
      muscle: type === 'muscle' ? value : selectedMuscle,
      equipment: type === 'equipment' ? value : selectedEquipment,
      difficulty: type === 'difficulty' ? value : selectedDifficulty
    };
    onFilter(filters);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    const filters = {
      search: value,
      muscle: selectedMuscle,
      equipment: selectedEquipment,
      difficulty: selectedDifficulty
    };
    onFilter(filters);
  };

  const hasActiveFilters = selectedMuscle !== 'All' || selectedEquipment !== 'All' || selectedDifficulty !== 'All' || search;

  const clearFilters = () => {
    setSearch('');
    onReset();
  };

  return (
    <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6">
      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <motion.div
            className={`relative transition-all duration-300 ${isSearchFocused ? 'ring-2 ring-red-500/50' : ''
              }`}
            style={{ borderRadius: '12px' }}
          >
            <input
              type="text"
              placeholder="Search exercises (e.g., cable crunch, squat)..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
              className="w-full bg-gray-800/50 border border-gray-700/50 rounded-xl px-12 py-3 text-white placeholder-gray-400 focus:outline-none focus:border-red-500/50 transition-all duration-300 text-sm"
            />
            <motion.i
              className="ri-search-line absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 flex items-center justify-center"
              animate={{ scale: isSearchFocused ? 1.1 : 1 }}
              transition={{ duration: 0.2 }}
            ></motion.i>
            {search && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                onClick={() => handleSearchChange('')}
                className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors w-4 h-4 flex items-center justify-center"
              >
                <motion.i
                  className="ri-close-line"
                  whileHover={{ rotate: 90 }}
                  transition={{ duration: 0.2 }}
                ></motion.i>
              </motion.button>
            )}
          </motion.div>
        </div>
      </div>

      {/* Filter Options */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Target Muscle */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-300 mb-3">
            <i className="ri-body-scan-line text-red-400 w-4 h-4 flex items-center justify-center"></i>
            Target Muscle
            {isLoadingFilters && (
              <div className="w-3 h-3 border border-gray-400 border-t-transparent rounded-full animate-spin"></div>
            )}
          </label>
          <div className="relative">
            <select
              value={selectedMuscle}
              onChange={(e) => handleFilterChange('muscle', e.target.value)}
              disabled={isLoadingFilters}
              className="w-full bg-gray-800/50 border border-gray-700/50 rounded-lg px-4 py-2.5 pr-10 text-white text-sm focus:outline-none focus:border-red-500/50 transition-all duration-300 appearance-none cursor-pointer hover:bg-gray-700/50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoadingFilters ? (
                <option value="">Loading muscles...</option>
              ) : (
                finalMuscleGroups.map((muscle) => (
                  <option key={muscle} value={muscle} className="bg-gray-800 text-white">
                    {muscle}
                  </option>
                ))
              )}
            </select>
            <motion.i
              className="ri-arrow-down-s-line absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4 flex items-center justify-center"
              animate={{ rotate: selectedMuscle !== 'All' ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            ></motion.i>
          </div>
        </div>

        {/* Equipment */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-300 mb-3">
            <i className="ri-tools-line text-red-400 w-4 h-4 flex items-center justify-center"></i>
            Equipment
            {isLoadingFilters && (
              <div className="w-3 h-3 border border-gray-400 border-t-transparent rounded-full animate-spin"></div>
            )}
          </label>
          <div className="relative">
            <select
              value={selectedEquipment}
              onChange={(e) => handleFilterChange('equipment', e.target.value)}
              disabled={isLoadingFilters}
              className="w-full bg-gray-800/50 border border-gray-700/50 rounded-lg px-4 py-2.5 pr-10 text-white text-sm focus:outline-none focus:border-red-500/50 transition-all duration-300 appearance-none cursor-pointer hover:bg-gray-700/50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoadingFilters ? (
                <option value="">Loading equipment...</option>
              ) : (
                finalEquipmentTypes.map((equipment) => (
                  <option key={equipment} value={equipment} className="bg-gray-800 text-white">
                    {equipment}
                  </option>
                ))
              )}
            </select>
            <motion.i
              className="ri-arrow-down-s-line absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4 flex items-center justify-center"
              animate={{ rotate: selectedEquipment !== 'All' ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            ></motion.i>
          </div>
        </div>

        {/* Difficulty */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-300 mb-3">
            <i className="ri-bar-chart-line text-red-400 w-4 h-4 flex items-center justify-center"></i>
            Difficulty
            {isLoadingFilters && (
              <div className="w-3 h-3 border border-gray-400 border-t-transparent rounded-full animate-spin"></div>
            )}
          </label>
          <div className="relative">
            <select
              value={selectedDifficulty}
              onChange={(e) => handleFilterChange('difficulty', e.target.value)}
              disabled={isLoadingFilters}
              className="w-full bg-gray-800/50 border border-gray-700/50 rounded-lg px-4 py-2.5 pr-10 text-white text-sm focus:outline-none focus:border-red-500/50 transition-all duration-300 appearance-none cursor-pointer hover:bg-gray-700/50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoadingFilters ? (
                <option value="">Loading difficulties...</option>
              ) : (
                finalDifficultyLevels.map((difficulty) => (
                  <option key={difficulty} value={difficulty} className="bg-gray-800 text-white">
                    {difficulty}
                  </option>
                ))
              )}
            </select>
            <motion.i
              className="ri-arrow-down-s-line absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4 flex items-center justify-center"
              animate={{ rotate: selectedDifficulty !== 'All' ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            ></motion.i>
          </div>
        </div>
      </div>

      {/* Filter Options Error */}
      <AnimatePresence>
        {hasFilterError && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg"
          >
            <div className="flex items-center gap-2 text-yellow-400 text-sm">
              <i className="ri-warning-line"></i>
              <span>Filter options couldn't be loaded. Using default options.</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter Summary */}
      <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-800/50">
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-400">
            Showing <span className="text-white font-medium">{totalExercises}</span> exercises
          </span>

          <AnimatePresence>
            {hasActiveFilters && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="flex items-center gap-2"
              >
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                <span className="text-xs text-red-400 font-medium">Filters Active</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {hasActiveFilters && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={clearFilters}
              className="flex items-center gap-2 px-3 py-1.5 bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 rounded-lg text-gray-300 hover:text-white transition-all duration-300 text-sm"
            >
              <motion.i
                className="ri-close-line w-3 h-3 flex items-center justify-center"
                whileHover={{ rotate: 90 }}
                transition={{ duration: 0.2 }}
              ></motion.i>
              Clear
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
