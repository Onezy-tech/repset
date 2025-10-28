// src/app/gym/GymDetailsCard.tsx
"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { GymStatus } from "@prisma/client";
import { Building2, Globe2, Mail, Map, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import React from "react";

export type FullGymMinimal = {
  name: string;
  address: string;
  phone?: string;
  email?: string;
  website?: string | null;
  latitude: number;
  longitude: number;
  status?: GymStatus;
};

type Props = {
  gym: FullGymMinimal;
};

const statusConfig = {
  ACTIVE: { label: "Active", color: "green" },
  PENDING: { label: "Pending", color: "yellow" },
  ON_TRIAL: { label: "On Trial", color: "blue" },
  SUSPENDED: { label: "Suspended", color: "orange" },
  EXPIRED: { label: "Expired", color: "red" },
  CLOSED: { label: "Closed", color: "gray" },
} as const;

export const GymDetailsCard: React.FC<Props> = ({ gym }) => {
  const { name, address, phone, email, website, latitude, longitude, status } =
    gym;
  const cfg = status ? statusConfig[status] ?? statusConfig.CLOSED : null;

  return (
    <Card className="rounded-xl shadow-lg bg-white">
      <CardHeader className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Building2 className="w-6 h-6 text-gray-400" />
          <h2 className="text-2xl font-semibold text-gray-900">{name}</h2>
        </div>
        {cfg && (
          <Badge
            className={`
              bg-${cfg.color}-100 text-${cfg.color}-800 
              border border-${cfg.color}-200
            `}
          >
            {cfg.label}
          </Badge>
        )}
      </CardHeader>

      <CardContent className="space-y-4 text-gray-700 text-sm">
        {/* Address */}
        <div className="flex items-start space-x-2">
          <MapPin className="w-5 h-5 text-red-600 mt-1 flex-shrink-0" />
          <span>{address}</span>
        </div>

        {/* Phone */}
        {phone && (
          <div className="flex items-center space-x-2">
            <Phone className="w-5 h-5 text-green-600 flex-shrink-0" />
            <a href={`tel:${phone}`} className="hover:text-green-600">
              {phone}
            </a>
          </div>
        )}

        {/* Email */}
        {email && (
          <div className="flex items-center space-x-2">
            <Mail className="w-5 h-5 text-blue-600 flex-shrink-0" />
            <a
              href={`mailto:${email}`}
              className="hover:text-blue-600 truncate"
              title={email}
            >
              {email}
            </a>
          </div>
        )}

        {/* Website */}
        {website && (
          <div className="flex items-center space-x-2">
            <Globe2 className="w-5 h-5 text-indigo-600 flex-shrink-0" />
            <a
              href={website}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-indigo-600 truncate"
              title={website}
            >
              {new URL(website).hostname}
            </a>
          </div>
        )}

        {/* View on Map */}
        <Link
          href={`https://www.google.com/maps?q=${latitude},${longitude}&z=15`}
          target="_blank"
          className="inline-flex items-center space-x-2 text-red-600 hover:underline"
        >
          <Map className="w-5 h-5" />
          <span>View on map</span>
        </Link>
      </CardContent>
    </Card>
  );
};
