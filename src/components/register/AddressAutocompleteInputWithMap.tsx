'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';

interface AddressAutocompleteInputWithMapProps {
  value: string;
  onChange: (value: string) => void;
  onLocationSelect?: (location: { lat: number; lng: number; address: string }) => void;
  placeholder?: string;
  className?: string;
}

export default function AddressAutocompleteInputWithMap({
  value,
  onChange,
  onLocationSelect,
  placeholder = "Enter address...",
  className = ""
}: AddressAutocompleteInputWithMapProps) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Mock address suggestions
  const mockSuggestions = [
    "123 Fitness Street, Los Angeles, CA 90210",
    "456 Gym Avenue, Beverly Hills, CA 90211",
    "789 Workout Blvd, Santa Monica, CA 90401",
    "321 Health Way, West Hollywood, CA 90069",
    "654 Strength Lane, Manhattan Beach, CA 90266"
  ];

  const handleInputChange = (inputValue: string) => {
    onChange(inputValue);
    
    if (inputValue.length > 2) {
      const filtered = mockSuggestions.filter(addr => 
        addr.toLowerCase().includes(inputValue.toLowerCase())
      );
      setSuggestions(filtered);
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    onChange(suggestion);
    setShowSuggestions(false);
    
    // Mock location data
    const mockLocation = {
      lat: 34.0522 + (Math.random() - 0.5) * 0.1,
      lng: -118.2437 + (Math.random() - 0.5) * 0.1,
      address: suggestion
    };
    
    onLocationSelect?.(mockLocation);
  };

  return (
    <div className="relative">
      <input
        type="text"
        value={value}
        onChange={(e) => handleInputChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:border-red-500 focus:ring-red-500/20 transition-all duration-200 ${className}`}
      />
      
      {showSuggestions && suggestions.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="absolute top-full left-0 right-0 z-10 mt-1 bg-gray-800 border border-gray-700 rounded-xl shadow-xl max-h-48 overflow-y-auto"
        >
          {suggestions.map((suggestion, index) => (
            <motion.button
              key={index}
              whileHover={{ backgroundColor: 'rgba(239, 68, 68, 0.1)' }}
              onClick={() => handleSuggestionClick(suggestion)}
              className="w-full px-4 py-3 text-left text-white hover:bg-red-500/10 transition-colors border-b border-gray-700/50 last:border-b-0"
            >
              <div className="flex items-center gap-2">
                <i className="ri-map-pin-line text-red-400 text-sm"></i>
                <span className="text-sm">{suggestion}</span>
              </div>
            </motion.button>
          ))}
        </motion.div>
      )}
    </div>
  );
}
