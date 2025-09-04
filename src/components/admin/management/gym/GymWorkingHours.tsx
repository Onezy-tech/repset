// src/app/gym/GymWorkingHours.tsx
"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { parseWorkingHours, sortWorkingHours } from "@/lib/working-hours-utils";
import { WorkingHour } from "@/types/types";
import { Clock } from "lucide-react";
import React from "react";

type Props = {
  workingHours: WorkingHour[] | string | null;
};

export const GymWorkingHours: React.FC<Props> = ({ workingHours }) => {
  const parsedHours = parseWorkingHours(workingHours);
  
  if (parsedHours.length === 0) return null;

  const sortedHours = sortWorkingHours(parsedHours);

  const formatTime = (time: string) => {
    const [h, m] = time.split(":");
    const dt = new Date();
    dt.setHours(+(h || "0"), +(m || "0"));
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
            key={wh.day}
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
