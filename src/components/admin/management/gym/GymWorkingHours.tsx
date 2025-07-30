// src/app/gym/GymWorkingHours.tsx
"use client";

import React from "react";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Clock } from "lucide-react";
import { WorkingHour } from "@/types/types";

type Props = {
  workingHours: WorkingHour[];
};

export const GymWorkingHours: React.FC<Props> = ({ workingHours }) => {
  if (!workingHours || workingHours.length === 0) return null;

  // Define the desired weekday order
  const dayOrder = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

  // Sort the hours according to our dayOrder array
  const sortedHours = [...workingHours].sort(
    (a, b) => dayOrder.indexOf(a.day) - dayOrder.indexOf(b.day)
  );

  const formatTime = (time: string) => {
    const [h, m] = time.split(":");
    const dt = new Date();
    dt.setHours(+h, +m);
    return dt.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  return (
    <Card className="rounded-xl shadow-lg bg-white">
      <CardHeader>
        <div className="flex items-center space-x-2">
          <Clock className="w-5 h-5 text-gray-600" />
          <h3 className="text-lg font-semibold text-gray-900">Working Hours</h3>
        </div>
      </CardHeader>

      <CardContent className="text-gray-700 text-sm space-y-2">
        {sortedHours.map((wh) => (
          <div
            key={wh.id || wh.day}
            className="flex justify-between items-center py-2 border-b last:border-b-0"
          >
            <span className="font-medium">{wh.day}</span>
            <span
              className={`px-2 py-1 rounded-full text-xs ${
                wh.isOpen
                  ? "bg-green-100 text-green-800"
                  : "bg-red-100 text-red-800"
              }`}
            >
              {wh.isOpen
                ? `${formatTime(wh.openTime)} – ${formatTime(wh.closeTime)}`
                : "Closed"}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};
