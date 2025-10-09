import React from "react";

export type Gym = {
  id: string;
  name: string;
  address?: string;
};

type GymCardProps = {
  gym: Gym;
  showJoinButton?: boolean;
  onJoin?: (gymId: string) => void;
};

export default function GymCard({
  gym,
  showJoinButton = false,
  onJoin = (id: string) => console.log('Join gym', id),
}: GymCardProps) {
  return (
    <div className="flex items-start space-x-4 p-4 border rounded-lg hover:shadow-lg transition-shadow">
      {/* Accent bar */}
      <div className="w-1 bg-red-600 rounded-full" />

      {/* Content */}
      <div className="flex-1">
        <h3 className="text-lg font-semibold text-gray-900">{gym.name}</h3>
        {gym.address && (
          <p className="text-sm text-gray-600 mt-1">{gym.address}</p>
        )}
      </div>

      {/* Optional Join button */}
      {showJoinButton && (
        <button
          onClick={() => onJoin(gym.id)}
          className="self-center px-4 py-1 bg-red-600 text-white text-sm font-medium rounded-full hover:bg-red-700 transition"
        >
          Join
        </button>
      )}
    </div>
  );
}
