"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  UserPlus,
  Calendar,
  Wrench,
  Bell,
  FileText,
  DollarSign,
  ArrowRight,
} from "lucide-react";

// Define each quick action with a dynamic path generator
type QuickAction = {
  title: string;
  description: string;
  Icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  color: "red" | "blue" | "green" | "purple" | "orange" | "indigo";
  path: (gymId: string) => string;
};

interface QuickActionsProps {
  gymId: string;
}

export default function QuickActions({ gymId }: QuickActionsProps) {
  const router = useRouter();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  const actions: QuickAction[] = [
    {
      title: "Add New Member",
      description: "Register a new gym member",
      Icon: UserPlus,
      color: "red",
      path: (id) => `/admin/${id}/management/members/add`,
    },
    {
      title: "Schedule Class",
      description: "Create a new fitness class",
      Icon: Calendar,
      color: "blue",
      path: (id) => `/admin/${id}/classes/schedule`,
    },
    {
      title: "Equipment Check",
      description: "Log equipment maintenance",
      Icon: Wrench,
      color: "green",
      path: (id) => `/admin/${id}/maintenance/equipment`,
    },
    {
      title: "Send Notification",
      description: "Notify all members",
      Icon: Bell,
      color: "purple",
      path: (id) => `/admin/${id}/notifications/send`,
    },
    {
      title: "Generate Report",
      description: "Create monthly report",
      Icon: FileText,
      color: "orange",
      path: (id) => `/admin/${id}/reports/generate`,
    },
    {
      title: "Manage Payments",
      description: "Process pending payments",
      Icon: DollarSign,
      color: "indigo",
      path: (id) => `/admin/${id}/payments`,
    },
  ];

  return (
    <div
      className={`bg-white rounded-lg shadow-lg p-6 transition-all duration-500 ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      }`}
    >
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-bold text-gray-900">Quick Actions</h2>
        <button className="text-sm text-red-600 hover:text-red-700">
          Customize
        </button>
      </div>

      <div className="space-y-3">
        {actions.map((act, index) => {
          const { Icon, color, title, description, path } = act;

          const bgTextClass =
            color === "red"
              ? "bg-red-100 text-red-600"
              : color === "blue"
              ? "bg-blue-100 text-blue-600"
              : color === "green"
              ? "bg-green-100 text-green-600"
              : color === "purple"
              ? "bg-purple-100 text-purple-600"
              : color === "orange"
              ? "bg-orange-100 text-orange-600"
              : "bg-indigo-100 text-indigo-600";

          return (
            <button
              key={index}
              onClick={() => router.push(path(gymId))}
              className={`w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-all duration-200 group ${
                isVisible
                  ? "opacity-100 translate-x-0"
                  : "opacity-0 translate-x-4"
              }`}
              style={{ transitionDelay: `${index * 100}ms` }}
            >
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-200 ${bgTextClass}`}
              >
                <Icon className="h-6 w-6" />
              </div>
              <div className="flex-1 text-left">
                <p className="font-medium text-gray-900 group-hover:text-red-600 transition-colors duration-200">
                  {title}
                </p>
                <p className="text-sm text-gray-600">{description}</p>
              </div>
              <ArrowRight className="h-5 w-5 text-gray-400 group-hover:text-red-600 transition-colors duration-200" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
