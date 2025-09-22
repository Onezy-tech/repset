
'use client';

import MemberLayout from '@/components/member/MemberLayout';
import ProgressSection from '@/components/member/ProgressSection';
import TodaysActivity from '@/components/member/TodaysActivity';
import SubscriptionCard from '@/components/member/subscription/dashboard-card/SubscriptionCard';
import { motion } from 'framer-motion';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import AddMeasurementModal from '../../../../../components/member/measurements/AddMeasurementModal';
import AddDietModal from '../../../../../components/member/modals/AddDietModal';
import AddWorkoutModal from '../../../../../components/member/modals/AddWorkoutModal';
import WorkoutRoutineModal from '../../../../../components/member/modals/WorkoutRoutineModal';

export default function MemberDashboardPage() {
  const params = useParams();
  const gymId = params?.gymId as string;

  // Modal states moved from ProgressSection
  const [showWorkoutModal, setShowWorkoutModal] = useState(false);
  const [showAddMeasurementModal, setShowAddMeasurementModal] = useState(false);
  const [showAddWorkoutModal, setShowAddWorkoutModal] = useState(false);
  const [showAddDietModal, setShowAddDietModal] = useState(false);
  const [selectedRoutineId, setSelectedRoutineId] = useState<string>('');
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5 }
    }
  };

  return (
    <MemberLayout>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6 sm:space-y-8"
      >
        {/* Progress Section */}
        <motion.div variants={itemVariants}>
          <ProgressSection
            onShowWorkoutModal={setShowWorkoutModal}
            onShowAddMeasurementModal={setShowAddMeasurementModal}
            onShowAddWorkoutModal={setShowAddWorkoutModal}
            onShowAddDietModal={setShowAddDietModal}
            onSetSelectedRoutineId={setSelectedRoutineId}
          />
        </motion.div>

        {/* Main Dashboard Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8">

          {/* Left Column - Primary Content */}
          <div className="xl:col-span-8 space-y-6 sm:space-y-8">
            {/* Subscription Card - Requirements 1.1, 7.1 */}

            <motion.div variants={itemVariants}>
              <SubscriptionCard gymId={gymId} />
            </motion.div>
          </div>

          {/* Right Column - Secondary Content */}
          {/* Right Column - Secondary Content */}
          <div className="xl:col-span-4 space-y-6 sm:space-y-8">
            {/* Quick Actions */}
            <motion.div variants={itemVariants}>
              <TodaysActivity />
            </motion.div>
          </div>
        </div>
      </motion.div>

      {/* Modals moved from ProgressSection */}
      <WorkoutRoutineModal
        isOpen={showWorkoutModal}
        onClose={() => setShowWorkoutModal(false)}
        routineId={selectedRoutineId}
      />

      {showAddMeasurementModal && (
        <AddMeasurementModal
          onClose={() => setShowAddMeasurementModal(false)}
          onSuccess={() => {
            // Optionally trigger a refetch or show success message
            setShowAddMeasurementModal(false);
          }}
        />
      )}

      <AddWorkoutModal
        isOpen={showAddWorkoutModal}
        onClose={() => setShowAddWorkoutModal(false)}
      />

      <AddDietModal
        isOpen={showAddDietModal}
        onClose={() => setShowAddDietModal(false)}
      />
    </MemberLayout>
  );
}
