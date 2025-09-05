"use client";

import { useGoogleMaps } from "@/components/providers/GoogleMapsProvider";
import { GoogleMap, Marker } from "@react-google-maps/api";
import { useMemo } from "react";

// Note: Google Maps Marker deprecation warning is expected here.
// The @react-google-maps/api library needs to be updated to use AdvancedMarkerElement.
// This is a library-level issue, not something we can fix directly.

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
  const { isLoaded } = useGoogleMaps();

  const mapContainerStyle = useMemo(
    () => ({ width: "100%", height: "100%" }),
    []
  );
  const centerObj = useMemo(
    () => ({ lat: center[0], lng: center[1] }),
    [center]
  );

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
