"use client";

import EmptyState from './EmptyState';

interface PlansEmptyStateProps {
  onCreatePlan?: () => void;
}

export default function PlansEmptyState({
  onCreatePlan
}: PlansEmptyStateProps) {
  return (
    <EmptyState
      icon="ri-vip-crown-line"
      title="No Membership Plans"
      description="Your gym doesn't have any membership plans yet. Create your first plan to start accepting members and generating revenue."
      actionLabel="Create First Plan"
      onAction={onCreatePlan}
    />
  );
}
