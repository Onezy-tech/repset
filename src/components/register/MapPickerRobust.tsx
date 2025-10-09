"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";

interface MapPickerProps {
  latitude: number | undefined;
  longitude: number | undefined;
  onLocationSelect: (lat: number, lng: number) => void;
  address?: string;
}

const THUMB_HEIGHT = 200;

export default function MapPickerRobust({
  latitude,
  longitude,
  onLocationSelect,
  address,
}: MapPickerProps) {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [tempLat, setTempLat] = useState<string>(latitude?.toString() || "19.076");
  const [tempLng, setTempLng] = useState<string>(longitude?.toString() || "72.8777");
  const [isGeocoding, setIsGeocoding] = useState(false);

  // Update temp values when props change
  useEffect(() => {
    if (latitude !== undefined && longitude !== undefined) {
      setTempLat(latitude.toString());
      setTempLng(longitude.toString());
    }
  }, [latitude, longitude]);

  // Simple geocoding using browser's geolocation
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
        setTempLat(lat.toString());
        setTempLng(lng.toString());
        onLocationSelect(lat, lng);
        setIsGeocoding(false);
      },
      (error) => {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error getting location:", error);
        setIsGeocoding(false);
        alert("Unable to get your location. Please enter coordinates manually.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleConfirmLocation = () => {
    const lat = parseFloat(tempLat);
    const lng = parseFloat(tempLng);
    
    if (isNaN(lat) || isNaN(lng)) {
      alert("Please enter valid latitude and longitude values.");
      return;
    }
    
    if (lat < -90 || lat > 90) {
      alert("Latitude must be between -90 and 90 degrees.");
      return;
    }
    
    if (lng < -180 || lng > 180) {
      alert("Longitude must be between -180 and 180 degrees.");
      return;
    }
    
    onLocationSelect(lat, lng);
    setIsPickerOpen(false);
  };

  const handleOpenPicker = () => {
    if (latitude !== undefined && longitude !== undefined) {
      setTempLat(latitude.toString());
      setTempLng(longitude.toString());
    }
    setIsPickerOpen(true);
  };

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
                    Choose coordinates or use current location
                  </p>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={handleOpenPicker}
                      className="px-3 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm transition"
                    >
                      Set Coordinates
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
            {/* Static map placeholder */}
            <div className="w-full h-full bg-gray-800 flex items-center justify-center">
              <div className="text-center">
                <i className="ri-map-pin-fill text-4xl text-red-500 mb-2" />
                <p className="text-white text-sm font-medium">Location Set</p>
                <p className="text-gray-400 text-xs">
                  {latitude.toFixed(6)}, {longitude.toFixed(6)}
                </p>
              </div>
            </div>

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
            className="bg-gray-900 rounded-2xl p-5 md:p-6 w-full max-w-2xl border border-gray-800"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Set your gym location coordinates"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-white font-bold">Set Your Gym Location</h3>
                <p className="text-gray-400 text-sm mt-1">
                  Enter coordinates or use your current location
                </p>
              </div>
              <button
                onClick={() => setIsPickerOpen(false)}
                className="text-gray-400 hover:text-white transition-colors"
                aria-label="Close"
              >
                <i className="ri-close-line text-xl" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Coordinates Input */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-white text-sm font-medium mb-2">
                    Latitude
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    value={tempLat}
                    onChange={(e) => setTempLat(e.target.value)}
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
                    value={tempLng}
                    onChange={(e) => setTempLng(e.target.value)}
                    className="w-full px-3 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm outline-none focus:border-red-500"
                    placeholder="72.877700"
                  />
                  <p className="text-xs text-gray-500 mt-1">Range: -180 to 180</p>
                </div>
              </div>

              {/* Quick Location Button */}
              <div className="text-center">
                <button
                  type="button"
                  onClick={useMyLocation}
                  disabled={isGeocoding}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white rounded-lg text-sm transition-colors flex items-center gap-2 mx-auto"
                >
                  {isGeocoding ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Getting Location...
                    </>
                  ) : (
                    <>
                      <i className="ri-navigation-line" />
                      Use My Current Location
                    </>
                  )}
                </button>
              </div>

              {/* Address hint */}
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

            <div className="flex flex-col md:flex-row gap-3 pt-6">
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
          </motion.div>
        </motion.div>
      )}
    </>
  );
}