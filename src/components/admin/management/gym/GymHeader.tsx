"use client";
import React from "react";
import { ChevronDown, CheckCircle, AlertCircle, XCircle } from "lucide-react";
import { GymStatus } from "@prisma/client";

type Gym = {
  id: string;
  name: string;
  status?: GymStatus;
};

type Props = {
  gyms: Gym[];
  selectedGym?: Gym;
  selectedGymId?: string;
  setSelectedGymId: (id: string) => void;
};

const getStatusIcon = (status?: GymStatus) => {
  switch (status) {
    case GymStatus.ACTIVE:
      return <CheckCircle className="w-4 h-4 text-green-500" />;
    case GymStatus.PENDING_APPROVAL:
      return <AlertCircle className="w-4 h-4 text-yellow-500" />;
    case GymStatus.SUSPENDED:
      return <XCircle className="w-4 h-4 text-orange-500" />;
    case GymStatus.CLOSED:
      return <XCircle className="w-4 h-4 text-red-500" />;
    default:
      return null;
  }
};

export const GymHeader: React.FC<Props> = ({
  gyms,
  selectedGym,
  selectedGymId,
  setSelectedGymId,
}) => {
  return (
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white shadow-md rounded-lg p-6">
      <div className="flex-1">
        <h1 className="text-3xl font-bold text-gray-900">Gym Management</h1>
        <p className="text-gray-500 mt-1">
          Select a gym to view its details and manage its operations.
        </p>
      </div>
      <div className="md:w-80">
        <div className="relative">
          <select
            value={selectedGymId || ""}
            onChange={(e) => setSelectedGymId(e.target.value)}
            className="w-full bg-white border border-gray-300 text-gray-800 rounded-lg px-4 py-3 appearance-none focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-200"
          >
            <option value="" disabled className="text-gray-500">
              Choose a gym...
            </option>
            {gyms.map((gym) => (
              <option key={gym.id} value={gym.id} className="text-gray-900">
                {gym.name}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
        </div>
      </div>
    </div>
  );
};
