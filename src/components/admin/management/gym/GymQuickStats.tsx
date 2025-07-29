"use client";
import React from "react";
import { Users, Calendar, DollarSign } from "lucide-react";

export const GymQuickStats: React.FC<{
  members: number;
  classes: number;
  plans: number;
}> = ({ members, classes, plans }) => (
  <div className="bg-white rounded-lg shadow-lg p-6 text-black">
    <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Stats</h3>
    <div className="space-y-4">
      <div className="flex justify-between">
        <div className="flex items-center space-x-2">
          <Users className="w-5 h-5 text-blue-600" />
          <span>Members</span>
        </div>
        <span className="font-semibold text-gray-900">{members}</span>
      </div>
      <div className="flex justify-between">
        <div className="flex items-center space-x-2">
          <Calendar className="w-5 h-5 text-green-600" />
          <span>Classes</span>
        </div>
        <span className="font-semibold text-gray-900">{classes}</span>
      </div>
      <div className="flex justify-between">
        <div className="flex items-center space-x-2">
          <DollarSign className="w-5 h-5 text-red-600" />
          <span>Plans</span>
        </div>
        <span className="font-semibold text-gray-900">{plans}</span>
      </div>
    </div>
  </div>
);
