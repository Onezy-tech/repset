"use client";
import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MapPin, Crosshair, Loader2 } from "lucide-react";
import { useLoadScript, GoogleMap, Marker } from "@react-google-maps/api";
import { api } from "@/trpc";

const MAP_HEIGHT = 210;
const LIBRARIES: Array<"places"> = ["places"];
const GOOGLE_API_KEY = process.env.GOOGLE_MAPS_API_KEY!;

type AddressAutocompleteInputWithMapProps = {
  value: string;
  onChange: (v: string) => void;
  lat?: number;
  lng?: number;
  setLatLng: (lat: number, lng: number) => void;
};

export const AddressAutocompleteInputWithMap = React.forwardRef<
  HTMLInputElement,
  AddressAutocompleteInputWithMapProps
>(({ value, onChange, lat, lng, setLatLng }, ref) => {
  const [inputValue, setInputValue] = useState(value || "");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);

  const { isLoaded } = useLoadScript({
    googleMapsApiKey: GOOGLE_API_KEY,
    libraries: LIBRARIES,
  });

  // tRPC hooks
  const autocomplete = api.googleMaps.autocomplete.useMutation();
  const placeDetails = api.googleMaps.placeDetails.useMutation();

  // Fetch suggestions via backend (tRPC)
  const fetchSuggestions = async (input: string) => {
    setSuggestions([]);
    if (input.length < 3) return;
    setLoading(true);
    try {
      const data = await autocomplete.mutateAsync({ input });
      setSuggestions(data.predictions || []);
    } catch {
      setSuggestions([]);
    }
    setLoading(false);
  };

  // Fetch place details via backend (tRPC)
  const pick = async (item: any) => {
    setLoading(true);
    try {
      const data = await placeDetails.mutateAsync({ place_id: item.place_id });
      const loc = data.result.geometry.location;
      onChange(data.result.formatted_address);
      setLatLng(loc.lat, loc.lng);
      setInputValue(data.result.formatted_address);
      setSuggestions([]);
    } catch {}
    setLoading(false);
  };

  // Browser geolocation + reverse geocode
  const handleGeoLocation = () => {
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setLatLng(latitude, longitude);
        fetch(
          `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${GOOGLE_API_KEY}`
        )
          .then((r) => r.json())
          .then((d) => {
            if (d.results?.[0]?.formatted_address) {
              onChange(d.results[0].formatted_address);
              setInputValue(d.results[0].formatted_address);
            }
          })
          .finally(() => setGeoLoading(false));
      },
      () => setGeoLoading(false)
    );
  };

  return (
    <div className="relative w-full">
      <div className="flex gap-2 mb-2 items-center">
        <div className="relative flex-1">
          <Input
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              onChange(e.target.value);
              fetchSuggestions(e.target.value);
            }}
            placeholder="Type address..."
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 150)}
            className="flex-1 pr-10"
          />
          {loading && (
            <span className="absolute right-2 top-1/2 -translate-y-1/2">
              <Loader2 className="animate-spin w-4 h-4 text-gray-400" />
            </span>
          )}
        </div>
        <Button
          variant="outline"
          type="button"
          onClick={handleGeoLocation}
          disabled={geoLoading}
        >
          {geoLoading ? (
            <Loader2 className="animate-spin w-4 h-4" />
          ) : (
            <Crosshair className="w-4 h-4 text-white" />
          )}
        </Button>
      </div>

      {/* Dropdown suggestions */}
      {focused && suggestions.length > 0 && (
        <div className="absolute z-10 w-full bg-white shadow rounded-lg max-h-60 overflow-y-auto">
          {suggestions.map((s: any, i: number) => (
            <button
              key={i}
              type="button"
              onMouseDown={() => pick(s)}
              className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2"
            >
              <MapPin className="text-blue-600" /> {s.description}
            </button>
          ))}
        </div>
      )}

      {/* Map */}
      <div className="mt-3 w-full h-[210px] rounded-lg overflow-hidden border">
        {isLoaded && lat && lng ? (
          <GoogleMap
            mapContainerStyle={{ width: "100%", height: MAP_HEIGHT }}
            center={{ lat, lng }}
            zoom={16}
            options={{
              disableDefaultUI: true,
              zoomControl: true,
              clickableIcons: false,
              gestureHandling: "greedy",
            }}
          >
            <Marker position={{ lat, lng }} />
          </GoogleMap>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            <MapPin size={32} /> Enter address to preview
          </div>
        )}
      </div>
    </div>
  );
});

AddressAutocompleteInputWithMap.displayName = "AddressAutocompleteInputWithMap";
