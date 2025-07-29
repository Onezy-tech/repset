"use client";
import React from "react";
import { MapPin, Phone, Mail, Globe, Clock } from "lucide-react";

type Props = {
  address: string;
  phone?: string;
  email?: string;
  website?: string;
  workingHours?: { day: string; open: string; close: string; isOpen: boolean }[];
};

export const GymContactInfo: React.FC<Props> = ({
  address, phone, email, website, workingHours,
}) => {
  const formatHours = () => {
    if (!workingHours) return "Not specified";
    const days = workingHours.filter((w) => w.isOpen);
    if (!days.length) return "Closed";
    return days
      .map((w) => `${w.day.slice(0,3)}: ${w.open}-${w.close}`)
      .join(", ");
  };
  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h3 className="font-medium text-gray-900 mb-3">Contact & Hours</h3>
      <ul className="space-y-3 text-gray-600">
        <li className="flex items-start">
          <MapPin className="w-4 h-4 mr-2 mt-1" /> {address}
        </li>
        {phone && (
          <li className="flex items-center">
            <Phone className="w-4 h-4 mr-2" /> {phone}
          </li>
        )}
        {email && (
          <li className="flex items-center">
            <Mail className="w-4 h-4 mr-2" /> {email}
          </li>
        )}
        {website && (
          <li className="flex items-center">
            <Globe className="w-4 h-4 mr-2" />
            <a href={website} className="text-red-600 hover:underline">
              {website}
            </a>
          </li>
        )}
        <li className="flex items-center">
          <Clock className="w-4 h-4 mr-2" /> {formatHours()}
        </li>
      </ul>
    </div>
  );
};
