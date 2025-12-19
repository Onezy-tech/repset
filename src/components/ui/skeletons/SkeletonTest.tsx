'use client';

import StaffCardSkeleton from './StaffCardSkeleton';
import MemberRowSkeleton from './MemberRowSkeleton';
import PlanCardSkeleton from './PlanCardSkeleton';
import StatCardSkeleton from './StatCardSkeleton';

/**
 * Test component to verify all skeleton loaders render correctly
 * This component can be used for testing and development purposes
 */
export default function SkeletonTest() {
  return (
    <div className="p-6 space-y-8 bg-gray-900 min-h-screen">
      <h1 className="text-white text-2xl font-bold">Skeleton Components Test</h1>
      
      {/* Stat Card Skeletons */}
      <section>
        <h2 className="text-white text-lg font-semibold mb-4">Stat Card Skeletons</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
        </div>
      </section>

      {/* Staff Card Skeletons */}
      <section>
        <h2 className="text-white text-lg font-semibold mb-4">Staff Card Skeletons</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          <StaffCardSkeleton />
          <StaffCardSkeleton />
          <StaffCardSkeleton />
        </div>
      </section>

      {/* Member Row Skeletons */}
      <section>
        <h2 className="text-white text-lg font-semibold mb-4">Member Row Skeletons</h2>
        <div className="space-y-4">
          <MemberRowSkeleton />
          <MemberRowSkeleton />
          <MemberRowSkeleton />
        </div>
      </section>

      {/* Plan Card Skeletons */}
      <section>
        <h2 className="text-white text-lg font-semibold mb-4">Plan Card Skeletons</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          <PlanCardSkeleton />
          <PlanCardSkeleton />
          <PlanCardSkeleton />
        </div>
      </section>
    </div>
  );
}
