"use client";

import { useGoogleMaps } from "@/components/providers/GoogleMapsProvider";
import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";

// Dynamic import of the wrapper component to avoid SSR issues
const GoogleMapWrapper = dynamic(() => import("./GoogleMapWrapper"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-gray-800 flex items-center justify-center">
      <div className="w-7 h-7 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
    </div>
  ),
});

interface MapPickerProps {
  latitude: number | undefined;
  longitude: number | undefined;
  onLocationSelect: (lat: number, lng: number) => void;
  address?: string;
}

const THUMB_HEIGHT = 200;
const MODAL_HEIGHT = 420;



export default function MapPickerHybrid({
  latitude,
  longitude,
  onLocationSelect,
  address,
}: MapPickerProps) {
  const { isLoaded, loadError } = useGoogleMaps();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [tempLat, setTempLat] = useState<number>(latitude ?? 19.076);
  const [tempLng, setTempLng] = useState<number>(longitude ?? 72.8777);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [useManualInput, setUseManualInput] = useState(false);

  const onLoad = useCallback((m: google.maps.Map) => {
    setMap(m);
  }, []);

  const onUnmount = useCallback(() => {
    setMap(null);
  }, []);

  useEffect(() => {
    if (latitude !== undefined && longitude !== undefined) {
      setTempLat(latitude);
      setTempLng(longitude);
    }
  }, [latitude, longitude]);

  const handleConfirmLocation = () => {
    onLocationSelect(tempLat, tempLng);
    setIsPickerOpen(false);
  };

  const handleOpenPicker = () => {
    if (latitude !== undefined && longitude !== undefined) {
      setTempLat(latitude);
      setTempLng(longitude);
      setTimeout(() => {
        if (map && isLoaded && !loadError) {
          map.panTo({ lat: latitude, lng: longitude });
          map.setZoom(15);
        }
      }, 100);
    }
    setIsPickerOpen(true);
  };

  const handleMapClick = (e: google.maps.MapMouseEvent) => {
    if (!e.latLng) return;
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
    setTempLat(lat);
    setTempLng(lng);
  };

  const useMyLocation = () => {
    if (!("geolocation" in navigator)) {
      alert("Geolocation is not supported by this browser.");
      return;
    }
    
    setIsGeocoding(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setTempLat(lat);
        setTempLng(lng);
        setIsGeocoding(false);
        if (map && isLoaded && !loadError) {
          map.panTo({ lat, lng });
          map.setZoom(15);
        }
      },
      () => {
        setIsGeocoding(false);
        alert("Unable to get your location. Please set coordinates manually.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  // Early return if components are not loaded
  if (loadError) {
    return (
      <div className="space-y-4">
        <div className="text-center">
          <i className="ri-map-pin-line text-3xl text-gray-400 mb-2" />
          <p className="text-white font-medium">Set Your Gym Location</p>
          <p className="text-gray-400 text-xs mb-3">
            Maps unavailable - using manual input
          </p>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-white text-sm font-medium mb-2">
              Latitude
            </label>
            <input
              type="number"
              step="0.000001"
              value={tempLat.toString()}
              onChange={(e) => setTempLat(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm outline-none focus:border-red-500"
              placeholder="19.076000"
            />
            <p className="text-xs text-gray-500 mt-1">Range: -90 to 90</p>
          </div>
          <div>
            <label className="block text-white text-sm font-medium mb-2">
              Longitude
            </label>
            <input
              type="number"
              step="0.000001"
              value={tempLng.toString()}
              onChange={(e) => setTempLng(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm outline-none focus:border-red-500"
              placeholder="72.877700"
            />
            <p className="text-xs text-gray-500 mt-1">Range: -180 to 180</p>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={useMyLocation}
            disabled={isGeocoding}
            className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white rounded-lg text-sm transition-colors flex items-center justify-center gap-2"
          >
            {isGeocoding ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Getting Location...
              </>
            ) : (
              <>
                <i className="ri-navigation-line" />
                Use My Location
              </>
            )}
          </button>
          <button
            onClick={handleConfirmLocation}
            className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm transition-colors flex items-center justify-center gap-2"
          >
            <i className="ri-check-line" />
            Set Location
          </button>
        </div>

        {address && (
          <div className="bg-gray-800/50 rounded-lg p-3">
            <p className="text-gray-400 text-xs mb-1">Address provided:</p>
            <p className="text-white text-sm">{address}</p>
            <p className="text-gray-500 text-xs mt-1">
              You can search for this address online to find coordinates
            </p>
          </div>
        )}
      </div>
    );
  }

  // Render fallback if Google Maps fails to load
  const renderFallback = () => (
    <div className="space-y-4">
      <div className="text-center">
        <i className="ri-map-pin-line text-3xl text-gray-400 mb-2" />
        <p className="text-white font-medium">Set Your Gym Location</p>
        <p className="text-gray-400 text-xs mb-3">
          {loadError ? "Maps unavailable - using manual input" : "Enter coordinates manually"}
        </p>
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-white text-sm font-medium mb-2">
            Latitude
          </label>
          <input
            type="number"
            step="0.000001"
            value={tempLat.toString()}
            onChange={(e) => setTempLat(parseFloat(e.target.value) || 0)}
            className="w-full px-3 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm outline-none focus:border-red-500"
            placeholder="19.076000"
          />
          <p className="text-xs text-gray-500 mt-1">Range: -90 to 90</p>
        </div>
        <div>
          <label className="block text-white text-sm font-medium mb-2">
            Longitude
          </label>
          <input
            type="number"
            step="0.000001"
            value={tempLng.toString()}
            onChange={(e) => setTempLng(parseFloat(e.target.value) || 0)}
            className="w-full px-3 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm outline-none focus:border-red-500"
            placeholder="72.877700"
          />
          <p className="text-xs text-gray-500 mt-1">Range: -180 to 180</p>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={useMyLocation}
          disabled={isGeocoding}
          className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white rounded-lg text-sm transition-colors flex items-center justify-center gap-2"
        >
          {isGeocoding ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Getting Location...
            </>
          ) : (
            <>
              <i className="ri-navigation-line" />
              Use My Location
            </>
          )}
        </button>
        <button
          onClick={handleConfirmLocation}
          className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm transition-colors flex items-center justify-center gap-2"
        >
          <i className="ri-check-line" />
          Set Location
        </button>
      </div>

      {address && (
        <div className="bg-gray-800/50 rounded-lg p-3">
          <p className="text-gray-400 text-xs mb-1">Address provided:</p>
          <p className="text-white text-sm">{address}</p>
          <p className="text-gray-500 text-xs mt-1">
            You can search for this address online to find coordinates
          </p>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* THUMBNAIL CARD */}
      <div
        className={[
          "relative rounded-xl overflow-hidden border transition-all duration-300",
          latitude && longitude
            ? "border-green-500/40 bg-green-500/5"
            : "border-gray-700 bg-gray-900/40",
        ].join(" ")}
        style={{ height: THUMB_HEIGHT }}
      >
        {!latitude || !longitude ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              {isGeocoding ? (
                <>
                  <div className="w-7 h-7 border-2 border-red-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-white text-sm font-medium">
                    Getting your location…
                  </p>
                </>
              ) : (
                <>
                  <i className="ri-map-pin-line text-3xl text-gray-400 mb-2" />
                  <p className="text-white font-medium">Set Your Gym Location</p>
                  <p className="text-gray-400 text-xs mb-3">
                    {loadError ? "Maps unavailable - use coordinates" : "Choose on map or use current location"}
                  </p>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={handleOpenPicker}
                      className="px-3 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm transition"
                    >
                      {loadError ? "Set Coordinates" : "Choose on Map"}
                    </button>
                    <button
                      type="button"
                      onClick={useMyLocation}
                      className="px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm transition"
                      disabled={isGeocoding}
                    >
                      Use My Location
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Show Google Map if loaded, otherwise show static placeholder */}
            {isLoaded && !loadError ? (
              <GoogleMapWrapper
                latitude={latitude}
                longitude={longitude}
                height={THUMB_HEIGHT}
                zoom={14}
                onLoad={onLoad}
                onUnmount={onUnmount}
                gestureHandling="cooperative"
              />
            ) : (
              <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                <div className="text-center">
                  <i className="ri-map-pin-fill text-4xl text-red-500 mb-2" />
                  <p className="text-white text-sm font-medium">Location Set</p>
                  <p className="text-gray-400 text-xs">
                    {latitude.toFixed(6)}, {longitude.toFixed(6)}
                  </p>
                </div>
              </div>
            )}

            {/* Overlay actions */}
            <div className="absolute top-2 right-2 flex flex-col gap-1">
              <span className="bg-black/60 text-white px-2 py-0.5 rounded-full text-[10px] border border-white/10">
                Confirmed
              </span>
              <button
                type="button"
                onClick={handleOpenPicker}
                className="px-2 py-1 rounded-full bg-white/10 text-white text-[10px] hover:bg-white/20 transition"
              >
                Change
              </button>
            </div>
          </>
        )}
      </div>

      {/* EXPANDED MODAL */}
      {isPickerOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          onClick={() => setIsPickerOpen(false)}
        >
          <motion.div
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-gray-900 rounded-2xl p-5 md:p-6 w-full max-w-4xl border border-gray-800"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Set your gym location"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-white font-bold">Choose Your Gym Location</h3>
                <p className="text-gray-400 text-sm mt-1">
                  {loadError || useManualInput ? "Enter coordinates manually" : "Click on the map or drag the marker"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {isLoaded && !loadError && (
                  <button
                    onClick={() => setUseManualInput(!useManualInput)}
                    className="text-xs px-2 py-1 bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
                  >
                    {useManualInput ? "Use Map" : "Manual Input"}
                  </button>
                )}
                <button
                  onClick={() => setIsPickerOpen(false)}
                  className="text-gray-400 hover:text-white transition-colors"
                  aria-label="Close"
                >
                  <i className="ri-close-line text-xl" />
                </button>
              </div>
            </div>

            {/* Show Google Map or fallback */}
            {isLoaded && !loadError && !useManualInput ? (
              <div className="rounded-xl overflow-hidden border border-gray-700 mb-4">
                <GoogleMapWrapper
                  latitude={tempLat}
                  longitude={tempLng}
                  height={MODAL_HEIGHT}
                  zoom={15}
                  onLoad={onLoad}
                  onUnmount={onUnmount}
                  onClick={handleMapClick}
                  onMarkerDragEnd={(e) => {
                    if (e.latLng) {
                      setTempLat(e.latLng.lat());
                      setTempLng(e.latLng.lng());
                    }
                  }}
                  draggableMarker={true}
                />
              </div>
            ) : (
              <div className="mb-4">
                {renderFallback()}
              </div>
            )}

            {/* Action buttons for map mode */}
            {isLoaded && !loadError && !useManualInput && (
              <div className="flex flex-col md:flex-row gap-3">
                <button
                  onClick={() => setIsPickerOpen(false)}
                  className="flex-1 px-4 py-2.5 bg-gray-700 hover:bg-gray-600 text-white rounded-xl font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmLocation}
                  className="flex-1 px-4 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <i className="ri-check-line" />
                  Confirm Location
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </>
  );
}