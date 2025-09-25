
'use client';

import { AttendanceErrorBoundary } from '@/components/staff/attendance/AttendanceErrorBoundary';
import AttendanceHeader from '@/components/staff/attendance/AttendanceHeader';
import AttendanceHistory from '@/components/staff/attendance/AttendanceHistory';
import AttendanceOverview from '@/components/staff/attendance/AttendanceOverview';
import CheckInOut from '@/components/staff/attendance/CheckInOut';
import { useParams } from 'next/navigation';

export default function StaffAttendancePage() {
  const params = useParams();
  const gymId = params?.gymId as string;



  return (
    <div>
      <div className="space-y-6">
        <AttendanceHeader />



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
