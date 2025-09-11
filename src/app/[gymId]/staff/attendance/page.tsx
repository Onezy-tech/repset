
'use client';

import StaffLayout from '@/components/staff/StaffLayout';
import AttendanceHeader from '@/components/staff/attendance/AttendanceHeader';
import AttendanceOverview from '@/components/staff/attendance/AttendanceOverview';
import CheckInOut from '@/components/staff/attendance/CheckInOut';
import AttendanceHistory from '@/components/staff/attendance/AttendanceHistory';
import LiveCapacity from '@/components/staff/attendance/LiveCapacity';

export default function StaffAttendancePage() {
  return (
    <div>
      <div className="space-y-6">
        <AttendanceHeader />
        <AttendanceOverview />
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <CheckInOut />
            <AttendanceHistory />
          </div>
          <div>
            <LiveCapacity />
          </div>
        </div>
      </div>
    </div>
  );
}
