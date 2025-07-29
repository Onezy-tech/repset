"use client";
import React from "react";
import { Image as ImageIcon } from "lucide-react";
import Link from "next/link";

export const GymGallery: React.FC<{
  images: { id: string; url: string; caption?: string }[];
}> = ({ images }) => (
  <div className="bg-white rounded-lg shadow-lg p-6">
    <div className="flex justify-between items-center mb-4">
      <h3 className="text-lg font-bold text-gray-900">Gallery</h3>
      <Link href="#" className="flex items-center text-red-600 hover:text-red-700">
        <ImageIcon className="w-4 h-4 mr-1" /> View All
      </Link>
    </div>
    <div className="grid grid-cols-2 gap-2">
      {images.slice(0, 4).map((img) => (
        <div key={img.id} className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
          <img
            src={img.url}
            alt={img.caption || "Gym image"}
            className="w-full h-full object-cover hover:scale-105 transition-transform"
          />
        </div>
      ))}
    </div>
    {images.length > 4 && (
      <p className="text-sm text-gray-500 mt-2 text-center">
        +{images.length - 4} more images
      </p>
    )}
  </div>
);
