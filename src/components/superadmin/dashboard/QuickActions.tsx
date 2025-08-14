"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const quickActions = [
  {
    title: "Create Admin",
    description: "Add a new platform administrator",
    icon: "ri-user-add-line",
    href: "/superadmin/admins/create",
    color: "text-purple-600",
  },
  {
    title: "Approve Gym",
    description: "Review and approve gym registrations",
    icon: "ri-building-add-line",
    href: "/superadmin/gyms?status=pending",
    color: "text-blue-600",
  },
  {
    title: "System Config",
    description: "Manage platform configurations",
    icon: "ri-settings-line",
    href: "/superadmin/settings",
    color: "text-green-600",
  },
  {
    title: "Database Backup",
    description: "Create manual database backup",
    icon: "ri-database-line",
    href: "/superadmin/backup",
    color: "text-orange-600",
  },
  {
    title: "View Logs",
    description: "Access system and audit logs",
    icon: "ri-file-list-line",
    href: "/superadmin/logs",
    color: "text-gray-600",
  },
  {
    title: "Security Center",
    description: "Monitor security events",
    icon: "ri-shield-line",
    href: "/superadmin/security",
    color: "text-red-600",
  },
];

export default function QuickActions() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <i className="ri-flash-line mr-2 text-purple-600"></i>
          Quick Actions
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {quickActions.map((action, index) => (
            <button
              key={index}
              className="flex items-start space-x-3 p-4 border rounded-lg hover:bg-gray-50 hover:border-purple-300 transition-all duration-200 text-left group"
              onClick={() => {
                // Handle navigation - you can implement routing here
                console.log(`Navigate to: ${action.href}`);
              }}
            >
              <div className={`${action.color} group-hover:scale-110 transition-transform duration-200`}>
                <i className={`${action.icon} text-xl`}></i>
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-medium text-gray-900 group-hover:text-purple-700 transition-colors">
                  {action.title}
                </h4>
                <p className="text-xs text-gray-500 mt-1">
                  {action.description}
                </p>
              </div>
              <i className="ri-arrow-right-line text-gray-400 group-hover:text-purple-600 transition-colors"></i>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
