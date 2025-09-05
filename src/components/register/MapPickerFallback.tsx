"use client";

import { useState } from "react";

interface MapPickerProps {
  latitude: number | undefined;
  longitude: number | undefined;
  onLocationSelect: (lat: number, lng: number) => void;
  address?: string;
}

export default function MapPickerFallback({
  latitude,
  longitude,
  onLocationSelect,
  address,
}: MapPickerProps) {
  const [tempLat, setTempLat] = useState<string>(latitude?.toString() || "19.076");
  const [tempLng, setTempLng] = useState<string>(longitude?.toString() || "72.8777");

  const handleConfirm = () => {
    const lat = parseFloat(tempLat);
    const lng = parseFloat(tempLng);
    if (!isNaN(lat) && !isNaN(lng)) {
      onLocationSelect(lat, lng);
    }
  };

  return (
    <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
      <div className="text-center mb-4">
        <i className="ri-map-pin-line text-3xl text-gray-400 mb-2" />
        <p className="text-white font-medium">Set Your Gym Location</p>
        <p className="text-gray-400 text-xs">
          Google Maps is loading... Use coordinates for now
        </p>
      </div>
      
      <div className="space-y-3">
        <div>
          <label className="block text-white text-sm font-medium mb-1">
            Latitude
          </label>
          <input
            type="number"
            step="0.000001"
            value={tempLat}
            onChange={(e) => setTempLat(e.target.value)}
            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
            placeholder="19.076"
          />
        </div>
        
        <div>
          <label className="block text-white text-sm font-medium mb-1">
            Longitude
          </label>
          <input
            type="number"
            step="0.000001"
            value={tempLng}
            onChange={(e) => setTempLng(e.target.value)}
            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
            placeholder="72.8777"
          />
        </div>
        
        <button
          onClick={handleConfirm}
          className="w-full px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition-colors"
        >
          Set Location
        </button>
        
        {latitude && longitude && (
          <div className="text-center text-xs text-green-400">
            Current: {latitude.toFixed(6)}, {longitude.toFixed(6)}
          </div>
        )}
      </div>
    </div>
  );
}