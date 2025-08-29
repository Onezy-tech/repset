"use client";

import { useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart
} from "recharts";
import { 
  TrendingUp, 
  TrendingDown, 
  Clock, 
  MessageSquare, 
  Users, 
  CheckCircle,
  AlertCircle,
  Star,
  Calendar,
  Download
} from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { TicketStatus, TicketPriority, GymRole } from "@/types/support";

interface SupportAnalyticsProps {
  dashboardContext?: string;
  className?: string;
}

export function SupportAnalytics({
  dashboardContext,
  className,
}: SupportAnalyticsProps) {
  const [dateRange, setDateRange] = useState<"7d" | "30d" | "90d" | "1y">("30d");
  const [selectedRole, setSelectedRole] = useState<GymRole | "all">("all");

  // Calculate date range
  const getDateRange = () => {
    const end = new Date();
    const start = new Date();
    
    switch (dateRange) {
      case "7d":
        start.setDate(end.getDate() - 7);
        break;
      case "30d":
        start.setDate(end.getDate() - 30);
        break;
      case "90d":
        start.setDate(end.getDate() - 90);
        break;
      case "1y":
        start.setFullYear(end.getFullYear() - 1);
        break;
    }
    
    return { start, end };
  };

  // Fetch analytics data
  const { data: statsData } = api.tickets.getStats.useQuery({
    dashboardContext,
    originatingRole: selectedRole === "all" ? undefined : selectedRole,
    dateRange: getDateRange(),
  });

  // Mock data for charts (in real app, this would come from API)
  const ticketTrendData = useMemo(() => [
    { date: "Jan", tickets: 45, resolved: 38 },
    { date: "Feb", tickets: 52, resolved: 41 },
    { date: "Mar", tickets: 48, resolved: 45 },
    { date: "Apr", tickets: 61, resolved: 52 },
    { date: "May", tickets: 55, resolved: 49 },
    { date: "Jun", tickets: 67, resolved: 58 },
  ], []);

  const priorityDistribution = useMemo(() => [
    { name: "Low", value: 35, color: "#10B981" },
    { name: "Medium", value: 45, color: "#F59E0B" },
    { name: "High", value: 15, color: "#EF4444" },
    { name: "Urgent", value: 5, color: "#DC2626" },
  ], []);

  const responseTimeData = useMemo(() => [
    { hour: "00", avgTime: 45 },
    { hour: "04", avgTime: 38 },
    { hour: "08", avgTime: 25 },
    { hour: "12", avgTime: 18 },
    { hour: "16", avgTime: 22 },
    { hour: "20", avgTime: 35 },
  ], []);

  const stats = statsData?.success ? statsData.data : null;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open": return "text-orange-600 bg-orange-100";
      case "pending": return "text-yellow-600 bg-yellow-100";
      case "resolved": return "text-green-600 bg-green-100";
      case "closed": return "text-gray-600 bg-gray-100";
      default: return "text-gray-600 bg-gray-100";
    }
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
  };

  return (
    <div className={cn("space-y-6", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Support Analytics</h2>
          <p className="text-gray-600">Track support performance and trends</p>
        </div>
        
        <div className="flex gap-2">
          <Select value={dateRange} onValueChange={(value: any) => setDateRange(value)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="1y">Last year</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={selectedRole} onValueChange={(value: any) => setSelectedRole(value)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              <SelectItem value={GymRole.MEMBER}>Members</SelectItem>
              <SelectItem value={GymRole.STAFF}>Staff</SelectItem>
              <SelectItem value={GymRole.ADMIN}>Admins</SelectItem>
            </SelectContent>
          </Select>
          
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tickets</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.total || 0}</div>
            <div className="flex items-center text-xs text-muted-foreground">
              <TrendingUp className="h-3 w-3 mr-1 text-green-500" />
              +12% from last period
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Response Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatDuration(stats?.averageResponseTime || 0)}
            </div>
            <div className="flex items-center text-xs text-muted-foreground">
              <TrendingDown className="h-3 w-3 mr-1 text-green-500" />
              -8% from last period
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resolution Rate</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats ? Math.round(((stats.byStatus.resolved + stats.byStatus.closed) / stats.total) * 100) : 0}%
            </div>
            <div className="flex items-center text-xs text-muted-foreground">
              <TrendingUp className="h-3 w-3 mr-1 text-green-500" />
              +5% from last period
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Satisfaction Score</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">4.2</div>
            <div className="flex items-center text-xs text-muted-foreground">
              <TrendingUp className="h-3 w-3 mr-1 text-green-500" />
              +0.3 from last period
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ticket Trends */}
        <Card>
          <CardHeader>
            <CardTitle>Ticket Trends</CardTitle>
            <CardDescription>Tickets created vs resolved over time</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={ticketTrendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Area 
                  type="monotone" 
                  dataKey="tickets" 
                  stackId="1"
                  stroke="#3B82F6" 
                  fill="#3B82F6" 
                  fillOpacity={0.6}
                  name="Created"
                />
                <Area 
                  type="monotone" 
                  dataKey="resolved" 
                  stackId="2"
                  stroke="#10B981" 
                  fill="#10B981" 
                  fillOpacity={0.6}
                  name="Resolved"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Priority Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Priority Distribution</CardTitle>
            <CardDescription>Breakdown of tickets by priority level</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={priorityDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {priorityDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex justify-center gap-4 mt-4">
              {priorityDistribution.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-sm">{item.name}: {item.value}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Response Time by Hour */}
        <Card>
          <CardHeader>
            <CardTitle>Response Time by Hour</CardTitle>
            <CardDescription>Average response time throughout the day</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={responseTimeData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hour" />
                <YAxis />
                <Tooltip formatter={(value) => [`${value} min`, "Avg Response Time"]} />
                <Line 
                  type="monotone" 
                  dataKey="avgTime" 
                  stroke="#8B5CF6" 
                  strokeWidth={2}
                  dot={{ fill: "#8B5CF6" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Status Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Ticket Status</CardTitle>
            <CardDescription>Current status distribution</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats && Object.entries(stats.byStatus).map(([status, count]) => (
                <div key={status} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge className={getStatusColor(status)}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{count}</span>
                    <div className="w-20 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full" 
                        style={{ 
                          width: `${stats.total > 0 ? (count / stats.total) * 100 : 0}%` 
                        }}
                      />
                    </div>
                    <span className="text-xs text-gray-500 w-10">
                      {stats.total > 0 ? Math.round((count / stats.total) * 100) : 0}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>Latest support ticket activities</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[
              { type: "created", ticket: "TKT-001234", user: "John Doe", time: "2 minutes ago" },
              { type: "resolved", ticket: "TKT-001233", user: "Support Agent", time: "15 minutes ago" },
              { type: "updated", ticket: "TKT-001232", user: "Jane Smith", time: "1 hour ago" },
              { type: "created", ticket: "TKT-001231", user: "Bob Wilson", time: "2 hours ago" },
            ].map((activity, index) => (
              <div key={index} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50">
                <div className={cn(
                  "w-2 h-2 rounded-full",
                  activity.type === "created" && "bg-blue-500",
                  activity.type === "resolved" && "bg-green-500",
                  activity.type === "updated" && "bg-yellow-500"
                )} />
                <div className="flex-1">
                  <span className="text-sm">
                    <span className="font-medium">{activity.user}</span>
                    {" "}
                    {activity.type === "created" && "created"}
                    {activity.type === "resolved" && "resolved"}
                    {activity.type === "updated" && "updated"}
                    {" "}
                    <span className="font-medium">{activity.ticket}</span>
                  </span>
                </div>
                <span className="text-xs text-gray-500">{activity.time}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Compact analytics widget for dashboards
export function SupportAnalyticsWidget({
  dashboardContext,
  className,
}: {
  dashboardContext?: string;
  className?: string;
}) {
  const { data: statsData } = api.tickets.getStats.useQuery({
    dashboardContext,
  });

  const stats = statsData?.success ? statsData.data : null;

  return (
    <Card className={cn("", className)}>
      <CardHeader>
        <CardTitle className="text-lg">Support Overview</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{stats?.total || 0}</div>
            <div className="text-sm text-gray-600">Total Tickets</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">
              {stats ? Math.round(((stats.byStatus.resolved + stats.byStatus.closed) / stats.total) * 100) : 0}%
            </div>
            <div className="text-sm text-gray-600">Resolved</div>
          </div>
        </div>
        
        <div className="mt-4 space-y-2">
          {stats && Object.entries(stats.byStatus).map(([status, count]) => (
            <div key={status} className="flex items-center justify-between text-sm">
              <span className="capitalize">{status}</span>
              <span className="font-medium">{count}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}