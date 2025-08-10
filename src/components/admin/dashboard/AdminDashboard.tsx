// app/admin/[id]/dashboard/page.tsx
import MembersList from "../management/members/MembersList";
import QuickActions from "./QuickActions";
import RecentActivity from "./RecentActivity";
import RevenueChart from "./RevenueChart";
import StatsCards from "./StatsCards";

export default function AdminDashboard({ id }: { id: string }) {
  return (
    <div className="space-y-6">
      <StatsCards />

      <div className="grid lg:grid-cols-2 gap-6">
        <RevenueChart />
        <RecentActivity />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <MembersList gymId={id} />
        </div>
        <QuickActions gymId={id} />
      </div>
    </div>
  );
}
