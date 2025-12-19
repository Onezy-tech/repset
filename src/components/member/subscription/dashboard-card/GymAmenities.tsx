'use client';

import { motion } from 'framer-motion';

interface GymAmenitiesProps {
  amenities: any; // Can be string[], string, JSON, or null from amenitiesJson field
  isLoading?: boolean;
}

export default function GymAmenities({ amenities, isLoading = false }: GymAmenitiesProps) {
  // Loading state
  if (isLoading) {
    return (
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-gray-300 mb-3">Gym Amenities:</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {[...Array(4)].map((_, index) => (
            <div key={index} className="flex items-center space-x-2 animate-pulse">
              <div className="w-4 h-4 bg-gray-700 rounded"></div>
              <div className="h-4 bg-gray-700 rounded flex-1"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Handle null or empty amenities
  if (!amenities || amenities.length === 0) {
    return (
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-gray-300 mb-3">Gym Amenities:</h4>
        <div className="flex items-center space-x-2 text-gray-500">
          <i className="ri-information-line text-sm"></i>
          <span className="text-sm">Amenities information is not available</span>
        </div>
      </div>
    );
  }

  // Parse amenities - handle different data structures from amenitiesJson
  const parsedAmenities = (() => {
    if (!amenities) return [];
    
    // If it's already an array, use it directly
    if (Array.isArray(amenities)) {
      return amenities.filter(amenity => typeof amenity === 'string' && amenity.trim().length > 0);
    }
    
    // If it's a string, try to parse as JSON
    if (typeof amenities === 'string') {
      try {
        const parsed = JSON.parse(amenities);
        if (Array.isArray(parsed)) {
          return parsed.filter(amenity => typeof amenity === 'string' && amenity.trim().length > 0);
        }
      } catch {
        // If JSON parsing fails, treat as a single amenity
        return [amenities];
      }
    }
    
    return [];
  })();

  return (
    <div className="mb-6">
      <h4 className="text-sm font-semibold text-gray-300 mb-3">Gym Amenities:</h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        {parsedAmenities.map((amenity, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
            className="flex items-center space-x-2"
          >
            <i className="ri-check-line text-blue-400 text-sm"></i>
            <span className="text-sm text-gray-300">{amenity}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
