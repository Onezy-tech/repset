"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Clock, User, Users, TrendingUp } from "lucide-react";
import { format } from "date-fns";

interface AttendanceEvent {
  id: string;
  user: {
    name: string;
    email: string;
    imageUrl?: string;
  };
  checkInAt: string;
  checkOutAt?: string;
  source: string;
  bridgeDevice?: {
    hostname: string;
    platform: string;
  };
}

interface AttendanceStats {
  currentlyInGym: number;
  todayTotal: number;
  recentEvents: AttendanceEvent[];
}

interface RealtimeAttendanceProps {
  gymId: string;
}

export default function RealtimeAttendance({ gymId }: RealtimeAttendanceProps) {
  const [stats, setStats] = useState<AttendanceStats>({
    currentlyInGym: 0,
    todayTotal: 0,
    recentEvents: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAttendanceData();
    
    // Set up WebSocket connection for real-time updates
    const ws = new WebSocket(`${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/api/ws/attendance?gymId=${gymId}`);
    
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'attendance_update') {
        handleRealtimeUpdate(data.attendance);
      }
    };

    return () => {
      ws.close();
    };
  }, [gymId]);

  const loadAttendanceData = async () => {
    try {
      const response = await fetch(`/api/gym/${gymId}/attendance/stats`);
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Error loading attendance data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRealtimeUpdate = (newAttendance: AttendanceEvent) => {
    setStats(prev => ({
      ...prev,
      currentlyInGym: newAttendance.checkOutAt ? prev.currentlyInGym - 1 : prev.currentlyInGym + 1,
      todayTotal: prev.todayTotal + (newAttendance.checkOutAt ? 0 : 1),
      recentEvents: [newAttendance, ...prev.recentEvents.slice(0, 9)] // Keep latest 10 events
    }));
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const getSourceBadge = (source: string) => {
    switch (source) {
      case 'MANUAL':
        return <Badge variant="secondary">Manual</Badge>;
      case 'BRIDGE':
        return <Badge variant="default">Auto</Badge>;
      default:
        return <Badge variant="outline">{source}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Currently in Gym</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.currentlyInGym}</div>
            <p className="text-xs text-muted-foreground">
              Active members right now
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Total</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.todayTotal}</div>
            <p className="text-xs text-muted-foreground">
              Total check-ins today
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recent Events</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.recentEvents.length}</div>
            <p className="text-xs text-muted-foreground">
              Last 10 activities
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Peak Hour</CardTitle>
            <User className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">6-8 PM</div>
            <p className="text-xs text-muted-foreground">
              Busiest time today
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>
            Live feed of member check-ins and check-outs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[400px]">
            <div className="space-y-4">
              {stats.recentEvents.map((event) => (
                <div key={event.id} className="flex items-center space-x-4 p-3 rounded-lg border">
                  <Avatar>
                    <AvatarImage src={event.user.imageUrl} />
                    <AvatarFallback>{getInitials(event.user.name || 'Unknown')}</AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {event.user.name || 'Unknown Member'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {event.checkOutAt ? 'Checked out' : 'Checked in'} • {format(new Date(event.checkInAt), 'h:mm a')}
                    </p>
                    {event.bridgeDevice && (
                      <p className="text-xs text-muted-foreground">
                        via {event.bridgeDevice.hostname}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    {getSourceBadge(event.source)}
                    <Badge variant={event.checkOutAt ? "destructive" : "default"}>
                      {event.checkOutAt ? "Out" : "In"}
                    </Badge>
                  </div>
                </div>
              ))}

              {stats.recentEvents.length === 0 && (
                <div className="text-center py-8">
                  <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Recent Activity</h3>
                  <p className="text-gray-500">
                    Member check-ins will appear here in real-time.
                  </p>
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
