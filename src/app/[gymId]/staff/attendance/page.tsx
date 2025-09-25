
'use client';

import { AttendanceErrorBoundary } from '@/components/staff/attendance/AttendanceErrorBoundary';
import AttendanceHeader from '@/components/staff/attendance/AttendanceHeader';
import AttendanceHistory from '@/components/staff/attendance/AttendanceHistory';
import AttendanceOverview from '@/components/staff/attendance/AttendanceOverview';
import CheckInOut from '@/components/staff/attendance/CheckInOut';
import { useStaffRealtimeAttendance } from '@/hooks/useRealtimeAttendance';
import { useParams } from 'next/navigation';

export default function StaffAttendancePage() {
  const params = useParams();
  const gymId = params?.gymId as string;

  // Initialize real-time attendance synchronization for the entire page
  const realtimeState = useStaffRealtimeAttendance(gymId);

  return (
    <div>
      <div className="space-y-6">
        <AttendanceHeader />

        {/* Real-time connection status indicator */}
        {realtimeState.isConnected && (
          <div className="flex items-center gap-2 text-sm text-green-400 bg-green-500/10 px-3 py-2 rounded-lg border border-green-500/20">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            Real-time updates active
          </div>
        )}

        {realtimeState.connectionError && (
          <div className="flex items-center gap-2 text-sm text-yellow-400 bg-yellow-500/10 px-3 py-2 rounded-lg border border-yellow-500/20">
            <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
            Using polling updates (WebSocket unavailable)
          </div>
        )}

        <AttendanceErrorBoundary componentName="AttendanceOverview">
          <AttendanceOverview />
        </AttendanceErrorBoundary>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <AttendanceErrorBoundary componentName="CheckInOut">
              <CheckInOut />
            </AttendanceErrorBoundary>

            <AttendanceErrorBoundary componentName="AttendanceHistory">
              <AttendanceHistory />
            </AttendanceErrorBoundary>
          </div>
        </div>
      </div>
    </div>
  );
}
