import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, AlertTriangle, CheckCircle, Pause } from "lucide-react";

type Stats = {
  total: number;
  pending: number;
  active: number;
  suspended: number;
};

export function StatsGrid({ stats }: { stats: Stats }) {
  const cardStyle = {
    color: "var(--card)",
    borderColor: "var(--border)",
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card className="shadow-lg bg-white" style={cardStyle}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Gyms</CardTitle>
          <Building2 className="h-4 w-4 opacity-70" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.total}</div>
          <p className="text-xs opacity-70">All registered gyms</p>
        </CardContent>
      </Card>

      <Card className="shadow-lg bg-white" style={cardStyle}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Pending Approval
          </CardTitle>
          <AlertTriangle className="h-4 w-4 text-yellow-300" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.pending}</div>
          <p className="text-xs opacity-70">Awaiting review</p>
        </CardContent>
      </Card>

      <Card className="shadow-lg bg-white" style={cardStyle}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Active Gyms</CardTitle>
          <CheckCircle className="h-4 w-4 text-green-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.active}</div>
          <p className="text-xs opacity-70">Currently operational</p>
        </CardContent>
      </Card>

      <Card className="shadow-lg bg-white" style={cardStyle}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Suspended</CardTitle>
          <Pause className="h-4 w-4 text-red-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.suspended}</div>
          <p className="text-xs opacity-70">Temporarily disabled</p>
        </CardContent>
      </Card>
    </div>
  );
}
