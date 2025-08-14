import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import PlatformStats from "@/components/superadmin/dashboard/PlatformStats";
import ActivityFeed from "@/components/superadmin/dashboard/ActivityFeed";
import SystemAlerts from "@/components/superadmin/dashboard/SystemAlerts";
import QuickActions from "@/components/superadmin/dashboard/QuickActions";

// Mock data - replace with actual data fetching from your API/database
const platformStats = {
  totalUsers: 15234,
  totalGyms: 456,
  totalRevenue: 234567,
  systemHealth: 98.5,
};

const recentActivities = [
  {
    id: 1,
    type: "user_registration",
    message: "New user registered: john.doe@example.com",
    timestamp: "2 minutes ago",
    severity: "info" as const,
  },
  {
    id: 2,
    type: "gym_registration",
    message: "New gym registered: FitZone Downtown",
    timestamp: "5 minutes ago",
    severity: "success" as const,
  },
  {
    id: 3,
    type: "security_alert",
    message: "Failed login attempts detected for admin account",
    timestamp: "12 minutes ago",
    severity: "warning" as const,
  },
  {
    id: 4,
    type: "system_update",
    message: "Database backup completed successfully",
    timestamp: "1 hour ago",
    severity: "success" as const,
  },
  {
    id: 5,
    type: "maintenance",
    message: "Scheduled maintenance completed",
    timestamp: "2 hours ago",
    severity: "info" as const,
  },
];

const systemAlerts = [
  {
    id: 1,
    title: "High Memory Usage",
    description: "Database server memory usage at 85%",
    severity: "warning" as const,
    timestamp: "30 minutes ago",
  },
  {
    id: 2,
    title: "SSL Certificate Renewal",
    description: "SSL certificate expires in 7 days",
    severity: "info" as const,
    timestamp: "2 hours ago",
  },
];

function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      {/* Stats Cards Skeleton */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="space-y-2">
              <Skeleton className="h-4 w-20" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-3 w-32 mt-2" />
            </CardContent>
          </Card>
        ))}
      </div>
      
      {/* Main Content Skeleton */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-32" />
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-24" />
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-2">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* System Alerts Skeleton */}
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-24" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(2)].map((_, i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function SuperAdminDashboard() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Super Admin Dashboard</h1>
          <p className="text-gray-600 mt-2">
            Platform overview and system management
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors">
            <i className="ri-refresh-line mr-2"></i>
            Refresh Data
          </button>
        </div>
      </div>

      <Suspense fallback={<LoadingSkeleton />}>
        {/* Platform Stats */}
        <PlatformStats stats={platformStats} />

        {/* Main Dashboard Grid */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Recent Activity */}
          <ActivityFeed activities={recentActivities} />

          {/* Quick Actions */}
          <QuickActions />
        </div>

        {/* System Alerts */}
        <SystemAlerts alerts={systemAlerts} />
      </Suspense>
    </div>
  );
}