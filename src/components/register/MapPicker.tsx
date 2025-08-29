"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { GoogleMap, LoadScript, Marker } from "@react-google-maps/api";

interface MapPickerProps {
  latitude: number | undefined;
  longitude: number | undefined;
  onLocationSelect: (lat: number, lng: number) => void;
  address?: string;
}

/** Compact thumbnail height for sidebar */
const THUMB_HEIGHT = 200; // px - smaller for sidebar
const MODAL_HEIGHT = 420; // px

const mapOptions: google.maps.MapOptions = {
  disableDefaultUI: false,
  zoomControl: true,
  streetViewControl: false,
  mapTypeControl: false,
  fullscreenControl: false,
};

export default function MapPicker({
  latitude,
  longitude,
  onLocationSelect,
  address,
}: MapPickerProps) {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [tempLat, setTempLat] = useState<number>(latitude ?? 19.076); // Mumbai default
  const [tempLng, setTempLng] = useState<number>(longitude ?? 72.8777);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [geocoder, setGeocoder] = useState<google.maps.Geocoder | null>(null);
  const [isGeocoding, setIsGeocoding] = useState(false);

  const onLoad = useCallback((m: google.maps.Map) => {
    setMap(m);
    setGeocoder(new google.maps.Geocoder());
  }, []);

  const onUnmount = useCallback(() => {
    setMap(null);
    setGeocoder(null);
  }, []);

  // Geocode when address changes and no fixed lat/lng
  useEffect(() => {
    if (address && geocoder && latitude == undefined && longitude == undefined) {
      setIsGeocoding(true);
      geocoder.geocode({ address }, (results, status) => {
        setIsGeocoding(false);
        if (status === "OK" && results?.[0]) {
          const loc = results[0].geometry.location;
          const lat = loc.lat();
          const lng = loc.lng();
          setTempLat(lat);
          setTempLng(lng);
          if (map) {
            map.panTo({ lat, lng });
            map.setZoom(15);
          }
        }
      });
    }
  }, [address, geocoder, latitude, longitude, map]);

  // Keep temp in sync when props update
  useEffect(() => {
    if (latitude != undefined && longitude != undefined) {
      setTempLat(latitude);
      setTempLng(longitude);
    }
  }, [latitude, longitude]);

  const handleConfirmLocation = () => {
    onLocationSelect(tempLat, tempLng);
    setIsPickerOpen(false);
  };

  const handleOpenPicker = () => {
    // When opening picker, ensure temp coordinates are set to current location if available
    if (latitude != undefined && longitude != undefined) {
      setTempLat(latitude);
      setTempLng(longitude);
      // Center the map on the existing location when modal opens
      setTimeout(() => {
        if (map) {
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
      setIsPickerOpen(true);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setTempLat(pos.coords.latitude);
        setTempLng(pos.coords.longitude);
        setIsPickerOpen(true);
      },
      () => setIsPickerOpen(true),
      { enableHighAccuracy: true, timeout: 7000 }
    );
  };

  return (
    <LoadScript
      googleMapsApiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!}
      libraries={["places"]}
    >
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
        {/* Loading / empty state */}
        {!latitude || !longitude ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              {isGeocoding ? (
                <>
                  <div className="w-7 h-7 border-2 border-red-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-white text-sm font-medium">
                    Finding your location…
                  </p>
                  {address ? (
                    <p className="text-gray-400 text-xs mt-1">
                      Searching: {address}
                    </p>
                  ) : null}
                </>
              ) : (
                <>
                  <i className="ri-map-pin-line text-3xl text-gray-400 mb-2" />
                  <p className="text-white font-medium">
                    Set Your Gym Location
                  </p>
                  <p className="text-gray-400 text-xs mb-3">
                    Choose on map or use current location
                  </p>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={handleOpenPicker}
                      className="px-3 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm transition"
                    >
                      Choose on Map
                    </button>
                    <button
                      type="button"
                      onClick={useMyLocation}
                      className="px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm transition"
                    >
                      Use my location
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Compact embedded map when we already have coords */}
            <GoogleMap
              mapContainerStyle={{ width: "100%", height: "100%" }}
              center={{ lat: latitude, lng: longitude }}
              zoom={14}
              options={{ ...mapOptions, gestureHandling: "cooperative" }}
              onLoad={onLoad}
              onUnmount={onUnmount}
            >
              <Marker
                position={{ lat: latitude, lng: longitude }}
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

            <div className="absolute bottom-2 left-2 text-[10px] text-white/90 bg-black/60 px-2 py-1 rounded">
              {latitude.toFixed(4)}, {longitude.toFixed(4)}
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
            aria-label="Choose your gym location on map"
          >
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-white font-bold">Choose Your Gym Location</h3>
                {latitude && longitude && (
                  <p className="text-gray-400 text-xs mt-1">
                    Updating existing location
                  </p>
                )}
              </div>
              <button
                onClick={() => setIsPickerOpen(false)}
                className="text-gray-400 hover:text-white transition-colors"
                aria-label="Close"
              >
                <i className="ri-close-line text-xl" />
              </button>
            </div>

            <p className="text-gray-400 text-xs mb-3">
              Click on the map or drag the marker. Use your current location for
              quicker setup.
            </p>

            <div className="rounded-xl overflow-hidden border border-gray-700">
              <GoogleMap
                mapContainerStyle={{ width: "100%", height: MODAL_HEIGHT }}
                center={{ lat: tempLat, lng: tempLng }}
                zoom={15}
                options={mapOptions}
                onLoad={onLoad}
                onUnmount={onUnmount}
                onClick={handleMapClick}
              >
                <Marker
                  position={{ lat: tempLat, lng: tempLng }}
                  draggable
                  onDragEnd={(e) => {
                    if (e.latLng) {
                      setTempLat(e.latLng.lat());
                      setTempLng(e.latLng.lng());
                    }
                  }}
                  icon={{
                    url:
                      "data:image/svg+xml;charset=UTF-8," +
                      encodeURIComponent(`
                        <svg width="34" height="34" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
                          <circle cx="20" cy="20" r="12" fill="#ef4444" stroke="#ffffff" stroke-width="3"/>
                          <circle cx="20" cy="20" r="4" fill="#ffffff"/>
                        </svg>
                      `),
                    scaledSize: new google.maps.Size(34, 34),
                    anchor: new google.maps.Point(17, 17),
                  }}
                />
              </GoogleMap>
            </div>

            {/* Coordinates + actions */}
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div>
                <label className="block text-white text-xs font-medium mb-1">
                  Latitude
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={tempLat.toFixed(6)}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (!isNaN(val)) {
                      setTempLat(val);
                      map?.panTo({ lat: val, lng: tempLng });
                    }
                  }}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm outline-none focus:border-red-500"
                />
              </div>
              <div>
                <label className="block text-white text-xs font-medium mb-1">
                  Longitude
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={tempLng.toFixed(6)}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (!isNaN(val)) {
                      setTempLng(val);
                      map?.panTo({ lat: tempLat, lng: val });
                    }
                  }}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm outline-none focus:border-red-500"
                />
              </div>
            </div>

            <div className="flex flex-col md:flex-row gap-3 pt-4">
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
    </LoadScript>
  );
}
