"use client";
import React from "react";

export const GymCreationInfo: React.FC<{
  createdAt: string;
  updatedAt: string;
  slug: string;
}> = ({ createdAt, updatedAt, slug }) => (
  <div className="bg-gray-50 rounded-lg p-4">
    <h3 className="font-medium text-gray-900 mb-2">Gym Information</h3>
    <ul className="text-sm text-gray-600 space-y-1">
      <li>Created: {new Date(createdAt).toLocaleDateString()}</li>
      <li>Updated: {new Date(updatedAt).toLocaleDateString()}</li>
      <li>Slug: {slug}</li>
    </ul>
  </div>
);
