"use client";

import { useState, useEffect } from "react";
import { LogIn, RefreshCw, Calendar, Trophy, UserCog } from "lucide-react";

type Activity = {
  id: number;
  user: string;
  action: string;
  time: string;
  Icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  color: "green" | "blue" | "purple" | "orange" | "red";
};

export default function RecentActivity() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  const activities: Activity[] = [
    {
      id: 1,
      user: "Sarah Johnson",
      action: "checked in",
      time: "2 minutes ago",
      Icon: LogIn,
      color: "green",
    },
    {
      id: 2,
      user: "Mike Chen",
      action: "renewed membership",
      time: "15 minutes ago",
      Icon: RefreshCw,
      color: "blue",
    },
    {
      id: 3,
      user: "Emma Wilson",
      action: "booked personal training",
      time: "1 hour ago",
      Icon: Calendar,
      color: "purple",
    },
    {
      id: 4,
      user: "James Rodriguez",
      action: "completed workout",
      time: "2 hours ago",
      Icon: Trophy,
      color: "orange",
    },
    {
      id: 5,
      user: "Lisa Anderson",
      action: "updated profile",
      time: "3 hours ago",
      Icon: UserCog,
      color: "red",
    },
  ];

  return (
    <div
      className={`bg-white rounded-lg shadow-lg p-6 transition-all duration-500 ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      }`}
    >
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-bold text-gray-900">Recent Activity</h2>
        <button className="text-sm text-red-600 hover:text-red-700">
          View All
        </button>
      </div>

      <div className="space-y-4">
        {activities.map((activity, index) => {
          const bgTextClass =
            activity.color === "green"
              ? "bg-green-100 text-green-600"
              : activity.color === "blue"
              ? "bg-blue-100 text-blue-600"
              : activity.color === "purple"
              ? "bg-purple-100 text-purple-600"
              : activity.color === "orange"
              ? "bg-orange-100 text-orange-600"
              : "bg-red-100 text-red-600";

          return (
            <div
              key={activity.id}
              className={`flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-all duration-200 cursor-pointer ${
                isVisible
                  ? "opacity-100 translate-x-0"
                  : "opacity-0 translate-x-4"
              }`}
              style={{ transitionDelay: `${index * 100}ms` }}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center ${bgTextClass}`}
              >
                <activity.Icon className="h-4 w-4" />
              </div>
              <div className="flex-1">
                <p className="text-sm">
                  <span className="font-medium text-gray-900">
                    {activity.user}
                  </span>{" "}
                  <span className="text-gray-600">{activity.action}</span>
                </p>
                <p className="text-xs text-gray-500">{activity.time}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
