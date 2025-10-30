'use client';

import BulkActionsBar from '@/components/admin/plans/BulkActionsBar';
import CreatePlanModal from '@/components/admin/plans/CreatePlanModal';
import PlanDetailDrawer from '@/components/admin/plans/PlanDetailDrawer';
import PlansFilters from '@/components/admin/plans/PlansFilters';
import PlansGrid from '@/components/admin/plans/PlansGrid';
import PlansHeader from '@/components/admin/plans/PlansHeader';
import PlansTable from '@/components/admin/plans/PlansTable';
import { api } from '@/trpc';
import { useParams } from 'next/navigation';
import { useState } from 'react';

export default function PlansPage() {
  const params = useParams() as { gymId?: string | string[] };
  const gymId = typeof params.gymId === "string"
    ? params.gymId
    : Array.isArray(params.gymId)
      ? params.gymId[0]
      : "";

  return <PlansContent gymId={gymId} />;
}

function PlansContent({ gymId }: { gymId: string | undefined }) {
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');
  const [selectedPlans, setSelectedPlans] = useState<string[]>([]);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    duration: '',
    priceRange: '',
    hasActiveSubs: false,
    status: 'all'
  });
  const [sortBy, setSortBy] = useState('popular');

  const utils = api.useUtils();

  const {
    data: plansData,
    isLoading,
    error,
    refetch,
  } = api.gym.plans.getAll.useQuery(gymId || "", {
    enabled: !!gymId,
  });

  const handlePlanCreated = async () => {
    // Invalidate and refetch the plans data
    await utils.gym.plans.getAll.invalidate(gymId || "");
    // Also trigger a manual refetch for immediate update
    await refetch();
  };

  if (!gymId) {
    return (
      <div className="text-red-400 bg-red-500/10 border border-red-500/20 rounded-md p-4 font-medium">
        Invalid gym ID
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-red-400 bg-red-500/10 border border-red-500/20 rounded-md p-4 font-medium">
        Something went wrong: {error.message}
      </div>
    );
  }

  const plans = plansData?.plans ?? [];

  return (
    <div className="space-y-6">
      {/* Header with KPIs */}
      <PlansHeader
        onCreatePlan={() => setIsCreateModalOpen(true)}
        gymId={gymId}
      />

      {/* Filters and Search */}
      <PlansFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filters={filters}
        onFiltersChange={setFilters}
        sortBy={sortBy}
        onSortChange={setSortBy}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {/* Bulk Actions Bar */}
      {selectedPlans.length > 0 && (
        <BulkActionsBar
          selectedCount={selectedPlans.length}
          onClearSelection={() => setSelectedPlans([])}
          selectedPlans={selectedPlans}
        />
      )}

      {/* Plans Content */}
      {viewMode === 'grid' ? (
        <PlansGrid
          plans={plans}
          loading={isLoading}
          searchQuery={searchQuery}
          filters={filters}
          sortBy={sortBy}
          selectedPlans={selectedPlans}
          onSelectionChange={setSelectedPlans}
          onPlanSelect={setSelectedPlanId}
          gymId={gymId}
        />
      ) : (
        <PlansTable
          plans={plans}
          loading={isLoading}
          searchQuery={searchQuery}
          filters={filters}
          sortBy={sortBy}
          selectedPlans={selectedPlans}
          onSelectionChange={setSelectedPlans}
          onPlanSelect={setSelectedPlanId}
          gymId={gymId}
        />
      )}

      {/* Modals and Drawers */}
      <CreatePlanModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        gymId={gymId}
        onPlanCreated={handlePlanCreated}
      />

      <PlanDetailDrawer
        planId={selectedPlanId}
        isOpen={selectedPlanId !== null}
        onClose={() => setSelectedPlanId(null)}
        gymId={gymId}
      />
    </div>
  );
}
