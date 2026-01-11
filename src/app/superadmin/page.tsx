import ActivityFeed from "@/components/superadmin/dashboard/ActivityFeed";
import PlatformStats from "@/components/superadmin/dashboard/PlatformStats";
import QuickActions from "@/components/superadmin/dashboard/QuickActions";
import SystemAlerts from "@/components/superadmin/dashboard/SystemAlerts";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { verifySuperAdminAccess } from "@/lib/superAdminAuth";
import { getSuperAdminDashboardData } from "@/server/services/superAdmin/serverHelpers";
import { redirect } from "next/navigation";
import { Suspense } from "react";

// Force dynamic rendering since we use auth() which requires headers
export const dynamic = 'force-dynamic';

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

async function DashboardContent() {
  // Fetch real data from server-side helper
  const dashboardResult = await getSuperAdminDashboardData();

  if (!dashboardResult.success) {
    throw new Error(dashboardResult.error);
  }

  const { stats, recentGyms, recentUsers, platformAnalytics } = dashboardResult.data;

  // Transform the data for the components
  const platformStats = {
    totalUsers: stats.totalUsers,
    totalGyms: stats.totalGyms,
    totalRevenue: stats.totalRevenue,
    systemHealth: 0.98 // Mock system health as 98%
  };

  // Convert recent activities from gym and user data
  const recentActivities = [
    ...recentGyms.map((gym, index) => ({
      id: index + 1,
      type: 'gym_registration',
      message: `New gym "${gym.name}" registered with ${gym.memberCount} members`,
      timestamp: new Date(gym.createdAt).toLocaleDateString(),
      severity: 'success' as const
    })),
    ...recentUsers.map((user, index) => ({
      id: recentGyms.length + index + 1,
      type: 'user_registration',
      message: `New user "${user.name || user.email}" joined as ${user.platformRoles}`,
      timestamp: new Date(user.createdAt).toLocaleDateString(),
      severity: 'info' as const
    }))
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 10);

  // Mock system alerts - replace with actual system monitoring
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

  return (
    <div className="space-y-6">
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
    </div>
  );
}

export default async function SuperAdminDashboard() {
  // Verify SuperAdmin access first
  const { isAuthorized } = await verifySuperAdminAccess();
  if (!isAuthorized) {
    redirect("/"); // Redirect unauthorized users
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-white">Super Admin Dashboard</h1>
          <p className="text-gray-400 mt-2">
            Platform overview and system management
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-lg hover:from-red-700 hover:to-red-800 transition-all duration-200 shadow-lg hover:shadow-red-500/20 flex items-center gap-2">
            <i className="ri-refresh-line"></i>
            <span className="hidden sm:inline">Refresh Data</span>
          </button>
        </div>
      </div>

      <Suspense fallback={<LoadingSkeleton />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}