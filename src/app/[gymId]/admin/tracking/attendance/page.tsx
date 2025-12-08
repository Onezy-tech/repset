'use client';

import AttendanceCharts from '@/components/admin/tracking/attendance/AttendanceCharts';
import AttendanceOverview from '@/components/admin/tracking/attendance/AttendanceOverview';
import AttendanceTable from '@/components/admin/tracking/attendance/AttendanceTable';
import { use, useMemo, useState } from 'react';

interface Props {
  params: Promise<{
    gymId: string;
  }>;
}

export default function AttendancePage({ params }: Props) {
  const { gymId } = use(params);
  const [selectedTimeframe, setSelectedTimeframe] = useState<'today' | 'week' | 'month'>('today');
  const [userTypeFilter, setUserTypeFilter] = useState<'all' | 'member' | 'staff'>('all');

  // Calculate date range based on timeframe
  const dateRange = useMemo(() => {
    const end = new Date();
    const start = new Date();

    switch (selectedTimeframe) {
      case 'today':
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
        break;
      case 'week':
        start.setDate(start.getDate() - 7);
        break;
      case 'month':
        start.setMonth(start.getMonth() - 1);
        break;
      default:
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
    }

    return { start, end };
  }, [selectedTimeframe]);

  return (
    <div>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Attendance Management</h1>
            <p className="text-gray-400 mt-1">Track member and staff attendance with real-time insights</p>
          </div>
        </div>

        {/* Content */}
        <div className="space-y-6">
          <AttendanceOverview gymId={gymId} />
          <AttendanceTable dateRange={dateRange} userTypeFilter={userTypeFilter} />
          <AttendanceCharts dateRange={dateRange} userTypeFilter={userTypeFilter} />
        </div>
      </div>
    </div>
  );
}
