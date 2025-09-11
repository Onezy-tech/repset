
import StaffLayout from '@/components/staff/StaffLayout';
import StaffDashboardOverview from '@/components/staff/dashboard/StaffDashboardOverview';
import TodaySchedule from '@/components/staff/dashboard/TodaySchedule';
import QuickActions from '@/components/staff/dashboard/QuickActions';
import RecentActivity from '@/components/staff/dashboard/RecentActivity';
import PerformanceMetrics from '@/components/staff/dashboard/PerformanceMetrics';

export default function StaffDashboard() {
  return (
    <div>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Dashboard</h1>
          <p className="text-gray-400">Welcome back! Here's your daily overview</p>
        </div>

        {/* Overview Cards */}
        <StaffDashboardOverview />

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Schedule & Actions */}
          <div className="lg:col-span-2 space-y-6">
            <TodaySchedule />
            <PerformanceMetrics />
          </div>

          {/* Right Column - Quick Actions & Activity */}
          <div className="space-y-6">
            <QuickActions />
            <RecentActivity />
          </div>
        </div>
      </div>
    </div>
  );
}
