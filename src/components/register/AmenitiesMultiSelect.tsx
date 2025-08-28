'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface AmenitiesMultiSelectProps {
  selectedAmenities: string[];
  onSelectionChange: (amenities: string[]) => void;
  availableAmenities?: Array<{
    id: string;
    name: string;
    icon: string;
    category: string;
  }>;
}

const defaultAmenities = [
  { id: 'cardio', name: 'Cardio Equipment', icon: 'ri-heart-pulse-line', category: 'Equipment' },
  { id: 'weights', name: 'Free Weights', icon: 'ri-weight-line', category: 'Equipment' },
  { id: 'machines', name: 'Strength Machines', icon: 'ri-robot-line', category: 'Equipment' },
  { id: 'lockers', name: 'Lockers', icon: 'ri-lock-line', category: 'Facilities' },
  { id: 'showers', name: 'Showers', icon: 'ri-drop-line', category: 'Facilities' },
  { id: 'parking', name: 'Parking', icon: 'ri-car-line', category: 'Convenience' },
  { id: 'wifi', name: 'WiFi', icon: 'ri-wifi-line', category: 'Convenience' },
  { id: 'personal-training', name: 'Personal Training', icon: 'ri-user-star-line', category: 'Services' },
];

export default function AmenitiesMultiSelect({
  selectedAmenities,
  onSelectionChange,
  availableAmenities = defaultAmenities
}: AmenitiesMultiSelectProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredAmenities = availableAmenities.filter(amenity =>
    amenity.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleAmenity = (amenityId: string) => {
    const newSelection = selectedAmenities.includes(amenityId)
      ? selectedAmenities.filter(id => id !== amenityId)
      : [...selectedAmenities, amenityId];
    
    onSelectionChange(newSelection);
  };

  const groupedAmenities = filteredAmenities.reduce((acc, amenity) => {
    if (!acc[amenity.category]) {
      acc[amenity.category] = [];
    }
    acc[amenity.category].push(amenity);
    return acc;
  }, {} as Record<string, typeof availableAmenities>);

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search amenities..."
          className="w-full px-4 py-2 pl-10 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-red-500"
        />
        <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
      </div>

      {/* Amenities by Category */}
      <div className="space-y-6">
        {Object.entries(groupedAmenities).map(([category, amenities]) => (
          <div key={category}>
            <h4 className="text-white font-medium mb-3">{category}</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {amenities.map((amenity) => (
                <motion.button
                  key={amenity.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => toggleAmenity(amenity.id)}
                  className={`p-3 rounded-lg border transition-all duration-200 text-left ${
                    selectedAmenities.includes(amenity.id)
                      ? 'bg-red-500/20 border-red-500/50 text-red-400'
                      : 'bg-gray-800/30 border-gray-700/50 text-gray-300 hover:border-red-500/30'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <i className={`${amenity.icon} text-lg`}></i>
                    <span className="text-sm font-medium">{amenity.name}</span>
                    {selectedAmenities.includes(amenity.id) && (
                      <i className="ri-check-line text-green-400 ml-auto"></i>
                    )}
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Selected Count */}
      <div className="text-center">
        <p className="text-gray-400 text-sm">
          {selectedAmenities.length} amenities selected
        </p>
      </div>
    </div>
  );
}