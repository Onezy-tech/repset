"use client";

import React, { Suspense, lazy, useState } from "react";

// Lazy load the map component only when needed
const MapPickerHybrid = lazy(() => import("./MapPickerHybrid"));

interface LazyMapPickerProps {
  latitude: number | undefined;
  longitude: number | undefined;
  onLocationSelect: (lat: number, lng: number) => void;
  address?: string;
}

// Loading skeleton component
const MapLoadingSkeleton = () => (
  <div className="w-full h-[200px] bg-gray-800/50 border border-gray-700 rounded-xl flex items-center justify-center">
    <div className="text-center">
      <div className="w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
      <p className="text-white text-sm font-medium">Loading map...</p>
      <p className="text-gray-400 text-xs">Preparing location picker</p>
    </div>
  </div>
);

// Error boundary for map loading failures
const MapErrorFallback = ({ onRetry }: { onRetry: () => void }) => (
  <div className="w-full h-[200px] bg-gray-800/50 border border-gray-700 rounded-xl flex items-center justify-center">
    <div className="text-center">
      <i className="ri-error-warning-line text-3xl text-red-400 mb-2" />
      <p className="text-white text-sm font-medium mb-2">Failed to load map</p>
      <button
        onClick={onRetry}
        className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 rounded text-red-400 text-xs transition-colors"
      >
        <i className="ri-refresh-line mr-1" />
        Retry
      </button>
    </div>
  </div>
);

export default function LazyMapPicker({
  latitude,
  longitude,
  onLocationSelect,
  address,
}: LazyMapPickerProps) {
  const [shouldLoadMap, setShouldLoadMap] = useState(false);
  const [mapError, setMapError] = useState(false);

  // Load map when user interacts or when coordinates are already set
  const handleLoadMap = () => {
    setShouldLoadMap(true);
    setMapError(false);
  };

  // Auto-load if coordinates are already set
  const hasCoordinates = latitude !== undefined && longitude !== undefined;

  if (!shouldLoadMap && !hasCoordinates) {
    return (
      <div className="w-full h-[200px] bg-gray-800/50 border border-gray-700 rounded-xl flex items-center justify-center">
        <div className="text-center">
          <i className="ri-map-pin-line text-3xl text-gray-400 mb-2" />
          <p className="text-white font-medium mb-2">Set Your Gym Location</p>
          <p className="text-gray-400 text-xs mb-3">
            Click to load the interactive map
          </p>
          <button
            onClick={handleLoadMap}
            className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm transition-colors flex items-center gap-2 mx-auto"
          >
            <i className="ri-map-line" />
            Load Map
          </button>
        </div>
      </div>
    );
  }

  if (mapError) {
    return <MapErrorFallback onRetry={handleLoadMap} />;
  }

  return (
    <Suspense fallback={<MapLoadingSkeleton />}>
      <ErrorBoundary onError={() => setMapError(true)}>
        <MapPickerHybrid
          latitude={latitude}
          longitude={longitude}
          onLocationSelect={onLocationSelect}
          address={address}
        />
      </ErrorBoundary>
    </Suspense>
  );
}

// Simple error boundary component
class ErrorBoundary extends React.Component<
  { children: React.ReactNode; onError: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; onError: () => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) {
      return null; // Let parent handle error display
    }

    return this.props.children;
  }
}