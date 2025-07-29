"use client";
import React from "react";
import { Zap } from "lucide-react";

export const GymAmenities: React.FC<{ amenities: { id: string; name: string }[] }> = ({
  amenities,
}) => (
  <div className="bg-white rounded-lg shadow-lg p-6">
    <div className="flex justify-between items-center mb-4">
      <h3 className="text-xl font-bold text-gray-900">Amenities</h3>
      <button className="text-red-600 hover:text-red-700">Manage</button>
    </div>
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {amenities.map((a) => (
        <div key={a.id} className="flex items-center space-x-2 bg-gray-50 p-3 rounded-lg">
          <Zap className="w-4 h-4 text-red-600" />
          <span className="text-gray-900">{a.name}</span>
        </div>
      ))}
    </div>
  </div>
);
