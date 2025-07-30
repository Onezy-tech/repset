// src/app/gym/GymGallery.tsx
"use client";
import React from "react";
import Link from "next/link";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Image as ImageIcon } from "lucide-react";

export const GymGallery: React.FC<{
  images: { id: string; url: string; caption?: string }[];
}> = ({ images }) => {
  if (!images.length) return null;
  return (
    <Card className="rounded-xl shadow-lg">
      <CardHeader className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-900">Gallery</h3>
        <Link
          href="#"
          className="flex items-center text-red-600 hover:text-red-700"
        >
          <ImageIcon className="w-4 h-4 mr-1" /> View All
        </Link>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-2">
          {images.slice(0, 4).map((img) => (
            <div
              key={img.id}
              className="aspect-square bg-gray-100 rounded-lg overflow-hidden"
            >
              <img
                src={img.url}
                alt={img.caption || "Gym image"}
                className="w-full h-full object-cover hover:scale-105 transition"
              />
            </div>
          ))}
        </div>
        {images.length > 4 && (
          <p className="text-sm text-gray-500 mt-2 text-center">
            +{images.length - 4} more
          </p>
        )}
      </CardContent>
    </Card>
  );
};
