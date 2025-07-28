"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { MapPin, List as ListIcon } from "lucide-react";
import Filters from "./Filters";
import GymCard from "./GymCard";
import GymMap from "./GymMap";

interface Gym {
  id: string;
  name: string;
  address?: string;
  latitude?: number;
  longitude?: number;
}

export default function ExplorePage() {
  const [gyms, setGyms] = useState<Gym[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    name: "",
    amenities: [] as string[],
    radius: 10,
    lat: 0,
    lng: 0,
  });
  const [view, setView] = useState<"list" | "map">("list");
  const [isVisible, setIsVisible] = useState(false);

  // mount animation
  useEffect(() => {
    setIsVisible(true);
  }, []);

  // get user location once
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition((pos) => {
      setFilters((f) => ({
        ...f,
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      }));
    });
  }, []);

  // fetch gyms on filter changes
  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      lat: filters.lat.toString(),
      lng: filters.lng.toString(),
      r: filters.radius.toString(),
    });
    filters.amenities.forEach((a) => params.append("amenities", a));
    if (filters.name) params.append("name", filters.name);

    fetch(`/api/gyms?${params}`)
      .then((res) => res.json())
      .then((data: Gym[]) => setGyms(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [filters]);

  return (
    <div
      className={`p-6 bg-gray-50 min-h-screen transition-all duration-500 transform ${
        isVisible ? "opacity-100" : "opacity-0 translate-y-4"
      }`}
    >
      {/* Page Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Explore Gyms</h1>
        <Link
          href="/gym/register"
          className="inline-block bg-blue-600 text-white px-5 py-2 rounded-lg shadow hover:bg-blue-700 transition"
        >
          Register Your Gym
        </Link>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Filters Panel */}
        <aside className="lg:w-1/4">
          <div className="bg-white rounded-lg shadow-lg p-4 mb-6">
            <h2 className="text-xl font-semibold mb-4">Filters</h2>
            <Filters filters={filters} onChange={setFilters} />
          </div>
        </aside>

        {/* List & Map Content */}
        <div className="flex-1 flex flex-col">
          {/* View Toggle */}
          <div className="flex justify-end mb-4 lg:hidden space-x-2">
            <button
              onClick={() => setView("list")}
              className={`flex items-center gap-1 px-3 py-1 rounded-lg transition ${
                view === "list"
                  ? "bg-red-600 text-white shadow"
                  : "bg-white text-gray-700 shadow-sm hover:bg-gray-100"
              }`}
            >
              <ListIcon className="w-5 h-5" /> List
            </button>
            <button
              onClick={() => setView("map")}
              className={`flex items-center gap-1 px-3 py-1 rounded-lg transition ${
                view === "map"
                  ? "bg-red-600 text-white shadow"
                  : "bg-white text-gray-700 shadow-sm hover:bg-gray-100"
              }`}
            >
              <MapPin className="w-5 h-5" /> Map
            </button>
          </div>

          <div className="flex-1 flex overflow-hidden">
            {/* Gym List */}
            <div
              className={`overflow-y-auto transition-all duration-500 ${
                view === "map" ? "hidden lg:block lg:w-1/2" : "w-full lg:w-1/2"
              }`}
            >
              <div className="space-y-4">
                {loading ? (
                  <div className="flex justify-center items-center h-full py-20">
                    <div className="w-10 h-10 border-4 border-blue-300 border-t-blue-600 rounded-full animate-spin" />
                  </div>
                ) : gyms.length > 0 ? (
                  gyms.map((gym) => (
                    <GymCard
                      key={gym.id}
                      gym={gym}
                      showJoinButton
                      onJoin={(id) => alert(`Joining gym ${id}`)}
                    />
                  ))
                ) : (
                  <p className="text-center text-gray-500 py-20">
                    No gyms found.
                  </p>
                )}
              </div>
            </div>

            {/* Map */}
            <div
              className={`transition-all duration-500 ${
                view === "list" ? "hidden lg:block lg:w-1/2" : "w-full lg:w-1/2"
              }`}
            >
              <GymMap gyms={gyms} center={[filters.lat, filters.lng]} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
