"use client";
import React from "react";
import { CheckCircle, AlertCircle, XCircle } from "lucide-react";
import { GymStatus } from "@/types/types";

const statusMap = {
  ACTIVE: { label: "Active", bg: "bg-green-100", fg: "text-green-800", Icon: CheckCircle },
  PENDING_APPROVAL: { label: "Pending", bg: "bg-yellow-100", fg: "text-yellow-800", Icon: AlertCircle },
  SUSPENDED: { label: "Suspended", bg: "bg-red-100", fg: "text-red-800", Icon: XCircle },
  CLOSED: { label: "Closed", bg: "bg-gray-100", fg: "text-gray-800", Icon: XCircle },
};

type Props = {
  name: string;
  status: GymStatus;
  description?: string;
};

export const GymBasicInfo: React.FC<Props> = ({ name, status, description }) => {
  const cfg = statusMap[status];
  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-900">{name}</h2>
        <div className={`px-2 py-1 rounded-full text-xs font-medium ${cfg.bg} ${cfg.fg}`}>
          <cfg.Icon className={`w-4 h-4 inline mr-1 ${cfg.fg}`} />
          {cfg.label}
        </div>
      </div>
      {description && <p className="text-gray-600">{description}</p>}
    </div>
  );
};
