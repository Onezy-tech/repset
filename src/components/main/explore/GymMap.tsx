"use client";

import { useMemo } from "react";
import { GoogleMap, Marker, useLoadScript } from "@react-google-maps/api";

type Gym = {
  id: string;
  name: string;
  address?: string;
  latitude?: number;
  longitude?: number;
};

export default function GymMap({
  gyms,
  center,
}: {
  gyms: Gym[];
  center: [number, number];
}) {
  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!,
  });

  const mapContainerStyle = useMemo(
    () => ({ width: "100%", height: "100%" }),
    []
  );
  const centerObj = useMemo(
    () => ({ lat: center[0], lng: center[1] }),
    [center]
  );

  if (loadError)
    return <div className="p-4 text-center">Error loading map</div>;
  if (!isLoaded) return <div className="p-4 text-center">Loading map…</div>;

  return (
    <GoogleMap
      mapContainerStyle={mapContainerStyle}
      zoom={13}
      center={centerObj}
    >
      {gyms.map((gym) =>
        gym.latitude && gym.longitude ? (
          <Marker
            key={gym.id}
            position={{ lat: gym.latitude, lng: gym.longitude }}
            title={gym.name}
          />
        ) : null
      )}
    </GoogleMap>
  );
}
