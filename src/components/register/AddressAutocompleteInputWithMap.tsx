"use client";
import React, { useState, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MapPin, Crosshair, Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { GoogleMap, Libraries, useLoadScript } from "@react-google-maps/api";
import { api } from "@/trpc";

const LIBRARIES: Libraries = ["places", "marker"];
const MAP_HEIGHT = 210;
const AUTOCOMPLETE_MINLEN = 3;
const MAP_OPTIONS: google.maps.MapOptions = {
  mapId: process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID,
  disableDefaultUI: true,
  zoomControl: true,
  clickableIcons: false,
  gestureHandling: "greedy",
  mapTypeControl: false,
  streetViewControl: false,
  fullscreenControl: false,
};

const GOOGLE_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!;

type Props = {
  value: string;
  onChange: (val: string) => void;
  lat?: number;
  lng?: number;
  setLatLng: (lat: number, lng: number) => void;
};

export const AddressAutocompleteInputWithMap: React.FC<Props> = ({
  value,
  onChange,
  lat,
  lng,
  setLatLng,
}) => {
  const [inputValue, setInputValue] = useState(value || "");
  const [loading, setLoading] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [focused, setFocused] = useState(false);

  const { isLoaded } = useLoadScript({
    googleMapsApiKey: GOOGLE_API_KEY,
    libraries: LIBRARIES,
  });

  const autocomplete = api.googleMaps.autocomplete.useMutation();
  const placeDetails = api.googleMaps.placeDetails.useMutation();

  // 1) Autocomplete suggestions
  const fetchSuggestions = async (input: string) => {
    setSuggestions([]);
    if (input.length < AUTOCOMPLETE_MINLEN) return;
    setLoading(true);
    try {
      const data = await autocomplete.mutateAsync({ input });
      setSuggestions(data.predictions || []);
    } finally {
      setLoading(false);
    }
  };

  // 2) Pick one suggestion → pull details
  const pickSuggestion = async (prediction: any) => {
    setLoading(true);
    try {
      const detail = await placeDetails.mutateAsync({
        place_id: prediction.place_id,
      });
      const loc = detail.result.geometry.location;
      const addr = detail.result.formatted_address;
      setLatLng(loc.lat, loc.lng);
      onChange(addr);
      setInputValue(addr);
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  };

  // 3) Reverse‐geocode typed address on blur
  const geocodeAddress = async (addr: string) => {
    if (!addr) return;
    setLoading(true);
    try {
      const data = await autocomplete.mutateAsync({ input: addr });
      if (data.predictions?.[0]) {
        await pickSuggestion(data.predictions[0]);
      }
    } finally {
      setLoading(false);
    }
  };

  // 4) Browser GPS
  const useMyLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation not supported.");
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const { latitude, longitude } = coords;
        setLatLng(latitude, longitude);
        try {
          const resp = await fetch(
            `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${GOOGLE_API_KEY}`
          );
          const json = await resp.json();
          if (json.status === "OK" && json.results[0]) {
            const addr = json.results[0].formatted_address;
            onChange(addr);
            setInputValue(addr);
          }
        } finally {
          setGeoLoading(false);
        }
      },
      () => {
        alert("Unable to fetch your location.");
        setGeoLoading(false);
      }
    );
  };

  // 5) AdvancedMarkerElement on map load
  const onMapLoad = useCallback(
    (map: google.maps.Map) => {
      // @ts-ignore: using new marker namespace
      new window.google.maps.marker.AdvancedMarkerElement({
        map,
        position: { lat: lat!, lng: lng! },
      });
    },
    [lat, lng]
  );

  return (
    <div className="relative w-full">
      {/* Address input + geolocate */}
      <div className="flex gap-2 mb-2 items-center">
        <div className="relative flex-1">
          <Input
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              onChange(e.target.value);
              fetchSuggestions(e.target.value);
            }}
            placeholder="Gym address"
            onFocus={() => setFocused(true)}
            onBlur={(e) => {
              setTimeout(() => setFocused(false), 150);
              geocodeAddress(e.target.value);
            }}
            className={`pr-10 ${focused ? "ring-2 ring-primary/50" : ""}`}
            autoComplete="off"
          />
          {loading && (
            <Loader2 className="absolute right-2 top-1/2 -translate-y-1/2 animate-spin text-muted-foreground" />
          )}
        </div>
        <Button variant="outline" onClick={useMyLocation} disabled={geoLoading}>
          {geoLoading ? (
            <Loader2 className="animate-spin w-4 h-4" />
          ) : (
            <Crosshair className="w-4 h-4 text-white" />
          )}
        </Button>
      </div>

      {/* Suggestions dropdown */}
      <AnimatePresence>
        {focused && suggestions.length > 0 && (
          <motion.ul
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="absolute z-20 w-full bg-popover rounded-lg shadow-md mt-1 max-h-60 overflow-y-auto border border-border"
          >
            {suggestions.map((s, i) => (
              <li
                key={i}
                onMouseDown={() => pickSuggestion(s)}
                className="flex items-center px-4 py-2 gap-2 cursor-pointer hover:bg-accent/50"
              >
                <MapPin className="text-primary" size={18} />
                <span className="text-foreground">{s.description}</span>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>

      {/* Map preview */}
      <div
        className="mt-3 w-full rounded-lg overflow-hidden border border-border bg-muted"
        style={{ height: MAP_HEIGHT }}
      >
        {isLoaded && lat != null && lng != null ? (
          <GoogleMap
            mapContainerStyle={{ width: "100%", height: MAP_HEIGHT }}
            center={{ lat, lng }}
            zoom={16}
            options={MAP_OPTIONS}
            onLoad={onMapLoad}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <MapPin size={32} />
            <span className="ml-3">Enter address to preview on map</span>
          </div>
        )}
      </div>
    </div>
  );
};

AddressAutocompleteInputWithMap.displayName = "AddressAutocompleteInputWithMap";
