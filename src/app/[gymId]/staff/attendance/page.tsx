
'use client';

import AttendanceHeader from '@/components/staff/attendance/AttendanceHeader';
import AttendanceHistory from '@/components/staff/attendance/AttendanceHistory';
import AttendanceOverview from '@/components/staff/attendance/AttendanceOverview';
import CheckInOut from '@/components/staff/attendance/CheckInOut';

export default function StaffAttendancePage() {
  return (
    <div>
      <div className="space-y-6">
        <AttendanceHeader />
        <AttendanceOverview />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <CheckInOut />
            <AttendanceHistory />
          </div>

        </div>
      </div>
    </div>
  );
}
