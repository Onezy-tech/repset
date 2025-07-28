"use client";

import { useState, useEffect } from "react";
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

  // get user location
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition((pos) => {
      setFilters((f) => ({
        ...f,
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      }));
    });
  }, []);

  // fetch gyms whenever filters change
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
    <div className="flex flex-col lg:flex-row h-full">
      <aside className="w-full lg:w-1/4 p-4 border-r overflow-y-auto">
        <Filters filters={filters} onChange={setFilters} />
        {loading ? (
          <p className="mt-4 text-center">Loading gyms…</p>
        ) : (
          <div className="space-y-4 mt-4">
            {gyms.map((g) => (
              <GymCard key={g.id} gym={g} />
            ))}
          </div>
        )}
      </aside>

      <section className="flex-1 h-full">
        <GymMap gyms={gyms} center={[filters.lat, filters.lng]} />
      </section>
    </div>
  );
}
