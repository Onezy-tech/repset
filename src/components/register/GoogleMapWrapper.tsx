"use client";

import { GoogleMap, Marker } from "@react-google-maps/api";
import { useCallback, useState } from "react";

interface GoogleMapWrapperProps {
  latitude: number;
  longitude: number;
  height: number;
  zoom?: number;
  onLoad?: (map: google.maps.Map) => void;
  onUnmount?: () => void;
  onClick?: (e: google.maps.MapMouseEvent) => void;
  onMarkerDragEnd?: (e: google.maps.MapMouseEvent) => void;
  draggableMarker?: boolean;
  gestureHandling?: "cooperative" | "greedy" | "none" | "auto";
}

const mapOptions: google.maps.MapOptions = {
  disableDefaultUI: false,
  zoomControl: true,
  streetViewControl: false,
  mapTypeControl: false,
  fullscreenControl: false,
};

export default function GoogleMapWrapper({
  latitude,
  longitude,
  height,
  zoom = 14,
  onLoad,
  onUnmount,
  onClick,
  onMarkerDragEnd,
  draggableMarker = false,
  gestureHandling = "cooperative",
}: GoogleMapWrapperProps) {
  const [map, setMap] = useState<google.maps.Map | null>(null);

  const handleLoad = useCallback((m: google.maps.Map) => {
    setMap(m);
    onLoad?.(m);
  }, [onLoad]);

  const handleUnmount = useCallback(() => {
    setMap(null);
    onUnmount?.();
  }, [onUnmount]);

  return (
    <GoogleMap
      mapContainerStyle={{ width: "100%", height: `${height}px` }}
      center={{ lat: latitude, lng: longitude }}
      zoom={zoom}
      options={{ ...mapOptions, gestureHandling }}
      onLoad={handleLoad}
      onUnmount={handleUnmount}
      onClick={onClick}
    >
      <Marker
        position={{ lat: latitude, lng: longitude }}
        draggable={draggableMarker}
        onDragEnd={onMarkerDragEnd}
        icon={{
          url:
            "data:image/svg+xml;charset=UTF-8," +
            encodeURIComponent(`
              <svg width="28" height="28" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
                <circle cx="16" cy="16" r="8" fill="#ef4444" stroke="#ffffff" stroke-width="2"/>
                <circle cx="16" cy="16" r="3" fill="#ffffff"/>
              </svg>
            `),
          scaledSize: new google.maps.Size(28, 28),
          anchor: new google.maps.Point(14, 14),
        }}
      />
    </GoogleMap>
  );
}