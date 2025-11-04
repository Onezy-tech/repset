'use client';

import CreatePlanModal from '@/components/admin/dashboard/modals/CreatePlanModal';
import BulkActionsBar from '@/components/admin/plans/BulkActionsBar';
import PlanDetailDrawer from '@/components/admin/plans/PlanDetailDrawer';
import PlansFilters from '@/components/admin/plans/PlansFilters';
import PlansGrid from '@/components/admin/plans/PlansGrid';
import PlansHeader from '@/components/admin/plans/PlansHeader';
import PlansTable from '@/components/admin/plans/PlansTable';
import GymComponentErrorBoundaryWrapper from '@/components/ui/error-boundaries/GymComponentErrorBoundary';
import { ErrorDisplay } from '@/components/ui/error-states';
import { api } from '@/trpc';
import { AnimatePresence, motion } from 'framer-motion';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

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
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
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

  // Enhanced retry function
  const handleRetryWithRecovery = async () => {
    try {
      await refetch();
      toast.success("Plans loaded successfully");
    } catch (error) {
      console.error("Failed to retry loading plans:", error);
      toast.error("Failed to load plans. Please try again.");
    }
  };

  const {
    data: plansData,
    isLoading,
    error,
    refetch,
  } = api.gym.plans.getAll.useQuery(gymId || "", {
    enabled: !!gymId,
    retry: (failureCount, error) => {
      // Custom retry logic
      return failureCount < 2 && error?.data?.httpStatus !== 404;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  const handlePlanCreated = async () => {
    try {
      // Invalidate and refetch the plans data
      await utils.gym.plans.getAll.invalidate(gymId || "");
      // Also trigger a manual refetch for immediate update
      await refetch();
      setIsCreateModalOpen(false);
      toast.success("Plan created and data refreshed successfully");
    } catch (error) {
      console.error("Failed to refresh plans after creation:", error);
      toast.error("Plan created but failed to refresh data. Please reload the page.");
    }
  };

  const handlePlanUpdated = async () => {
    try {
      // Invalidate and refetch the plans data
      await utils.gym.plans.getAll.invalidate(gymId || "");
      // Also trigger a manual refetch for immediate update
      await refetch();
      setIsCreateModalOpen(false);
      toast.success("Plan updated and data refreshed successfully");
    } catch (error) {
      console.error("Failed to refresh plans after update:", error);
      toast.error("Plan updated but failed to refresh data. Please reload the page.");
    }
  };

  const handleEditPlan = (planId: string) => {
    setSelectedPlanId(planId);
    setModalMode('edit');
    setIsCreateModalOpen(true);
  };

  const handleViewPlan = (planId: string) => {
    setSelectedPlanId(planId);
    setModalMode('view');
    setIsCreateModalOpen(true);
  };

  const handleCreatePlan = () => {
    setSelectedPlanId(null);
    setModalMode('create');
    setIsCreateModalOpen(true);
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
      <GymComponentErrorBoundaryWrapper
        componentName="PlansPage"
        onRetry={handleRetryWithRecovery}
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="min-h-[400px] flex items-center justify-center"
        >
          <ErrorDisplay
            title="Failed to Load Plans"
            error={error}
            onRetry={handleRetryWithRecovery}
            showReload={true}
          />
        </motion.div>
      </GymComponentErrorBoundaryWrapper>
    );
  }

  const plans = plansData?.plans ?? [];

  return (
    <GymComponentErrorBoundaryWrapper
      componentName="PlansPage"
      onRetry={handleRetryWithRecovery}
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="space-y-6"
      >
        {/* Header with KPIs */}
        <PlansHeader
          onCreatePlan={handleCreatePlan}
          gymId={gymId}
        />

        {/* Main Content Container */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-4 sm:p-6"
        >
          {/* Filters and Search */}
          <div className="mb-6">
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
          </div>

          {/* Bulk Actions Bar */}
          <AnimatePresence>
            {selectedPlans.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="mb-6"
              >
                <BulkActionsBar
                  selectedCount={selectedPlans.length}
                  onClearSelection={() => setSelectedPlans([])}
                  selectedPlans={selectedPlans}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Plans Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={viewMode}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              {viewMode === 'grid' ? (
                <PlansGrid
                  plans={plans}
                  loading={isLoading}
                  searchQuery={searchQuery}
                  filters={filters}
                  sortBy={sortBy}
                  selectedPlans={selectedPlans}
                  onSelectionChange={setSelectedPlans}
                  onPlanSelect={handleViewPlan}
                  onPlanEdit={handleEditPlan}
                  gymId={gymId}
                  error={error}
                  onRetry={handleRetryWithRecovery}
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
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {/* Modals and Drawers */}
        <CreatePlanModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          mode={modalMode}
          planId={selectedPlanId || undefined}
          onPlanCreated={handlePlanCreated}
          onPlanUpdated={handlePlanUpdated}
        />

        <PlanDetailDrawer
          planId={selectedPlanId}
          isOpen={selectedPlanId !== null}
          onClose={() => setSelectedPlanId(null)}
          gymId={gymId}
        />
      </motion.div>
    </GymComponentErrorBoundaryWrapper>
  );
}
