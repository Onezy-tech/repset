
'use client';

import ClassesCalendar from '@/components/staff/classes/ClassesCalendar';
import ClassesHeader from '@/components/staff/classes/ClassesHeader';
import ClassesOverview from '@/components/staff/classes/ClassesOverview';
import TodayClasses from '@/components/staff/classes/TodayClasses';

export default function StaffClassesPage() {
  return (
    <div>
      <div className="space-y-6">
        <ClassesHeader />
        <ClassesOverview />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <ClassesCalendar />
          </div>
          <div>
            <TodayClasses />
          </div>
        </div>
      </div>
    </div>
  );
}
