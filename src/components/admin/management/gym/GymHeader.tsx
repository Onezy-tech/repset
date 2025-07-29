"use client";
import React from "react";
import { GymSelector } from "./GymSelector";

type GymHeaderProps = {
  gyms: { id: string; name: string; address: string }[];
  selectedGymId?: string;
  setSelectedGymId: (id: string) => void;
};

export const GymHeader: React.FC<GymHeaderProps> = ({
  gyms,
  selectedGymId,
  setSelectedGymId,
}) => (
  <header className="flex items-center justify-between p-4 bg-white shadow-md">
    <h1 className="text-2xl font-bold text-gray-800">Gym Management</h1>
    <GymSelector
      gyms={gyms.map((gym: { id: string; name: string; address: string }) => ({
        id: gym.id,
        name: gym.name,
        address: gym.address,
      }))}
      selectedId={selectedGymId ?? null}
      onSelect={setSelectedGymId}
    />
  </header>
);
