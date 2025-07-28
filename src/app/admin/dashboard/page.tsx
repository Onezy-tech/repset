import StatsCards from "@/components/admin/StatsCards";
import RevenueChart from "@/components/admin/RevenueChart";
import RecentActivity from "@/components/admin/RecentActivity";
import MembersList from "@/components/admin/MembersList";
import QuickActions from "@/components/admin/QuickActions";

export default function AdminOverviewPage() {
  return (
    <div className="space-y-6">
      <StatsCards />
      <div className="grid lg:grid-cols-2 gap-6">
        <RevenueChart />
        <RecentActivity />
      </div>
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <MembersList />
        </div>
        <QuickActions />
      </div>
    </div>
  );
}
