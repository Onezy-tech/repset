"use client";
import { ChangeEvent } from "react";

type FiltersState = {
  name: string;
  amenities: string[];
  radius: number;
  lat: number;
  lng: number;
};

type Props = {
  filters: FiltersState;
  onChange: (f: FiltersState) => void;
};

const ALL_AMENITIES = ["Pool", "Sauna", "Weights", "Cardio", "Yoga"];

export default function Filters({ filters, onChange }: Props) {
  const toggleAmenity = (amenity: string) =>
    onChange({
      ...filters,
      amenities: filters.amenities.includes(amenity)
        ? filters.amenities.filter((a) => a !== amenity)
        : [...filters.amenities, amenity],
    });

  return (
    <div>
      {/* Search */}
      <input
        type="text"
        placeholder="Search gyms..."
        value={filters.name}
        onChange={(e: ChangeEvent<HTMLInputElement>) =>
          onChange({ ...filters, name: e.target.value })
        }
        className="w-full p-2 border rounded mb-4"
      />

      {/* Radius Slider */}
      <div className="mb-4">
        <label className="block mb-1">
          Radius: <strong>{filters.radius} km</strong>
        </label>
        <input
          type="range"
          min={1}
          max={50}
          value={filters.radius}
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            onChange({ ...filters, radius: +e.target.value })
          }
          className="w-full"
        />
      </div>

      {/* Amenities */}
      <div>
        <p className="font-medium mb-2">Amenities</p>
        {ALL_AMENITIES.map((amenity) => (
          <label key={amenity} className="flex items-center mb-1">
            <input
              type="checkbox"
              checked={filters.amenities.includes(amenity)}
              onChange={() => toggleAmenity(amenity)}
              className="mr-2"
            />
            {amenity}
          </label>
        ))}
      </div>
    </div>
  );
}
