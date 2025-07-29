"use client";
import React from "react";
import { PlusCircle, FilePlus, UserPlus, UserCheck } from "lucide-react";
import Link from "next/link";

export const GymQuickActions: React.FC<{ gymId: string }> = ({ gymId }) => (
  <div className="bg-white rounded-lg shadow-lg p-6">
    <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h3>
    <div className="space-y-3">
      <Link
        href="/gym/register"
        className="flex items-center justify-center w-full px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
      >
        <PlusCircle className="w-4 h-4 mr-2" /> Add New Gym
      </Link>

      <Link
        href={`/admin/${gymId}/management/plans/add`}
        className="flex items-center justify-center w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
      >
        <FilePlus className="w-4 h-4 mr-2" /> Create Gym Plan
      </Link>

      <Link
        href={`/admin/${gymId}/management/members/add`}
        className="flex items-center justify-center w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
      >
        <UserPlus className="w-4 h-4 mr-2" /> Add Member
      </Link>

      <Link
        href={`/admin/${gymId}/management/staff/add`}
        className="flex items-center justify-center w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
      >
        <UserCheck className="w-4 h-4 mr-2" /> Add Staff
      </Link>
    </div>
  </div>
);
