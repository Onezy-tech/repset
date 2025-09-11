
'use client';

import ScheduleHeader from '@/components/staff/schedule/ScheduleHeader';
import ScheduleStats from '@/components/staff/schedule/ScheduleStats';
import UpcomingShifts from '@/components/staff/schedule/UpcomingShifts';
import WeeklySchedule from '@/components/staff/schedule/WeeklySchedule';

export default function StaffSchedulePage() {
  return (
    <div>
      <div className="space-y-6">
        <ScheduleHeader />

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Main Schedule */}
          <div className="lg:col-span-3">
            <WeeklySchedule />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <ScheduleStats />
            <UpcomingShifts />
          </div>
        </div>
      </div>
    </div>
  );
}
