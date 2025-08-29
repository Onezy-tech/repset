/**
 * GymLocation (Sidebar variant)
 * Compact UI for side panels: condensed header, icon actions, lazy map, trimmed lists
 */

"use client";

import React, { useState, useMemo, useCallback, useRef } from "react";
import { motion, useInView } from "framer-motion";
import {
  GoogleMap,
  Marker,
  InfoWindow,
  useLoadScript,
} from "@react-google-maps/api";
import { api } from "@/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

import { MapPin, Navigation, ExternalLink, Clock } from "lucide-react";
import { cardVariants, fadeVariants } from "@/lib/motion-config";
import { GymLocationData } from "./types";

interface GymLocationProps {
  gymId: string;
}

const MAP_HEIGHT = 220;
const mapContainerStyle = { width: "100%", height: `${MAP_HEIGHT}px` };
const defaultCenter = { lat: 28.6139, lng: 77.209 };

export default function GymLocation({ gymId }: GymLocationProps) {
  const [selectedMarker, setSelectedMarker] = useState<string | null>(null);

  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!,
  });

  const { data: gymResponse, isLoading } = api.gym.byId.getGymById.useQuery(
    { id: gymId },
    { enabled: !!gymId }
  );
  const gym = gymResponse?.data;

  const data: GymLocationData = useMemo(
    () => ({
      address: gym?.address || "",
      latitude: gym?.latitude || defaultCenter.lat,
      longitude: gym?.longitude || defaultCenter.lng,
      timezone: gym?.timezone || "Asia/Kolkata",
    }),
    [gym]
  );

  const mapCenter = useMemo(
    () => ({
      lat: data.latitude || defaultCenter.lat,
      lng: data.longitude || defaultCenter.lng,
    }),
    [data.latitude, data.longitude]
  );

  /* Lazy-load the map only when the card scrolls into view */
  const mapRef = useRef<HTMLDivElement>(null);
  const inView = useInView(mapRef, { amount: 0.25, once: true });

  const openDirections = useCallback(() => {
    const url =
      data.latitude && data.longitude
        ? `https://www.google.com/maps/dir/?api=1&destination=${data.latitude},${data.longitude}`
        : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
            data.address || ""
          )}`;
    window.open(url, "_blank");
  }, [data]);

  const openMaps = useCallback(() => {
    const url =
      data.latitude && data.longitude
        ? `https://www.google.com/maps/search/?api=1&query=${data.latitude},${data.longitude}`
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            data.address || ""
          )}`;
    window.open(url, "_blank");
  }, [data]);

  if (isLoading) {
    return (
      <Card className="rounded-2xl">
        <CardHeader>
          <Skeleton className="h-5 w-44" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-[180px] w-full rounded-lg" />
          <Skeleton className="h-12 w-full rounded" />
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div
      variants={cardVariants}
      initial="hidden"
      animate="visible"
      className="space-y-4"
    >
      {/* Location (compact) */}
      <Card className="rounded-2xl bg-gray-900 p-0">
        <CardHeader className="flex items-center justify-between py-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <MapPin className="h-4 w-4" />
            Location & Directions
          </CardTitle>

          {/* icon-only actions for side card */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={openDirections}
              title="Get Directions"
              aria-label="Get Directions"
            >
              <Navigation className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={openMaps}
              title="View on Maps"
              aria-label="View on Maps"
            >
              <ExternalLink className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {/* Name + Address */}
          <motion.div
            variants={fadeVariants}
            className="rounded-lg bg-muted/40 p-3"
          >
            <p className="font-semibold">{gym?.name}</p>
            <p className="text-xs text-muted-foreground line-clamp-2">
              {data.address}
            </p>
            <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              Timezone: <Badge variant="secondary">{data.timezone}</Badge>
            </div>
          </motion.div>

          {/* Map (lazy) */}
          <motion.div
            variants={fadeVariants}
            className="overflow-hidden rounded-lg border"
            ref={mapRef}
          >
            {!inView ? (
              <div className="h-[220px] w-full bg-muted/40" />
            ) : loadError ? (
              <div className="h-[220px] w-full bg-muted/40 flex items-center justify-center text-muted-foreground">
                Error loading map
              </div>
            ) : !isLoaded ? (
              <div className="h-[220px] w-full bg-muted/40 flex items-center justify-center text-muted-foreground">
                Loading map...
              </div>
            ) : (
              <GoogleMap
                mapContainerStyle={mapContainerStyle}
                center={mapCenter}
                zoom={15}
                options={{
                  zoomControl: true,
                  streetViewControl: false,
                  mapTypeControl: false,
                  fullscreenControl: false,
                }}
              >
                <Marker
                  position={mapCenter}
                  onClick={() => setSelectedMarker("gym")}
                  title={gym?.name}
                />
                {selectedMarker === "gym" && (
                  <InfoWindow
                    position={mapCenter}
                    onCloseClick={() => setSelectedMarker(null)}
                  >
                    <div className="p-1.5">
                      <h3 className="text-sm font-semibold">{gym?.name}</h3>
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {data.address}
                      </p>
                    </div>
                  </InfoWindow>
                )}
              </GoogleMap>
            )}
          </motion.div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
