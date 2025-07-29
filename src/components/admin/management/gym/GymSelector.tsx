"use client";
import React from "react";
import { ChevronDown, Building2 } from "lucide-react";

type Props = {
  gyms: { id: string; name: string; address: string }[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

export const GymSelector: React.FC<Props> = ({
  gyms,
  selectedId,
  onSelect,
}) => {
  const [open, setOpen] = React.useState(false);
  const sel = gyms.find((g) => g.id === selectedId);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center justify-between w-64 px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg hover:bg-gray-100 text-black"
      >
        <div className="flex items-center">
          <Building2 className="w-4 h-4 text-gray-500 mr-2" />
          <span className="truncate">{sel?.name || "Select Gym"}</span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-gray-500 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>
      {open && (
        <ul className="absolute left-0 mt-1 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
          {gyms.map((g) => (
            <li key={g.id}>
              <button
                onClick={() => {
                  onSelect(g.id);
                  setOpen(false);
                }}
                className={`w-full text-left px-4 py-3 hover:bg-gray-50 ${
                  selectedId === g.id
                    ? "bg-red-50 text-red-900"
                    : "text-gray-900"
                }`}
              >
                <div className="font-medium">{g.name}</div>
                <div className="text-sm text-gray-500 truncate">
                  {g.address}
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
