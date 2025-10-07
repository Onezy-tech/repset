
'use client';

import MemberLayout from '@/components/member/MemberLayout';
import MeasurementsHeader from '@/components/member/measurements/MeasurementsHeader';
import BodyStatsOverview from '@/components/member/measurements/BodyStatsOverview';
import MeasurementHistory from '@/components/member/measurements/MeasurementHistory';
import ProgressCharts from '@/components/member/measurements/ProgressCharts';
import BodyComposition from '@/components/member/measurements/BodyComposition';
import MeasurementGoals from '@/components/member/measurements/MeasurementGoals';
import AddMeasurementModal from '@/components/member/measurements/AddMeasurementModal';
import { MeasurementErrorBoundary } from '@/components/member/measurements/MeasurementErrorBoundary';
import { useState } from 'react';

export default function MeasurementsPage() {
  const [showAddModal, setShowAddModal] = useState(false);

  return (
    <MemberLayout>
      <MeasurementErrorBoundary>
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-gray-950">
          <div className="space-y-4 sm:space-y-6 lg:space-y-8 p-4 sm:p-6">
            <MeasurementsHeader onAddMeasurement={() => setShowAddModal(true)} />
            
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6">
              <div className="xl:col-span-2 space-y-4 sm:space-y-6">
                <BodyStatsOverview />
                <ProgressCharts />
                <MeasurementHistory />
              </div>
              
              <div className="space-y-4 sm:space-y-6">
                <BodyComposition />
                <MeasurementGoals />
              </div>
            </div>
          </div>
          
          {showAddModal && (
            <AddMeasurementModal 
              onClose={() => setShowAddModal(false)}
              onSuccess={() => setShowAddModal(false)}
            />
          )}
        </div>
      </MeasurementErrorBoundary>
    </MemberLayout>
  );
}
