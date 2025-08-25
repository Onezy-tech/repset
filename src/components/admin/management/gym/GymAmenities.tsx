// src/app/gym/GymAmenities.tsx
"use client";
import React from "react";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Zap } from "lucide-react";

export const GymAmenities: React.FC<{
  amenities: string[] | { id: string; name: string }[];
}> = ({ amenities }) => {
  if (!amenities.length) return null;
  return (
    <Card className="rounded-xl shadow-lg bg-white">
      <CardHeader>
        <h3 className="text-lg font-semibold text-gray-900">Amenities</h3>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {amenities.map((a, index) => (
            <div
              key={typeof a === 'string' ? `amenity-${index}` : a.id}
              className="flex items-center space-x-2 bg-gray-50 p-3 rounded-lg border border-gray-200 hover:bg-gray-100 transition"
            >
              <Zap className="w-4 h-4 text-red-600" />
              <span className="text-gray-800 text-sm font-medium">
                {typeof a === 'string' ? a : a.name}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
