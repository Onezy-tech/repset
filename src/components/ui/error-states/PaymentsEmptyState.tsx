"use client";

import EmptyState from './EmptyState';

interface PaymentsEmptyStateProps {
  hasFilters: boolean;
  searchTerm: string;
  filterStatus: string;
  filterMethod: string;
  onClearFilters: () => void;
}

export default function PaymentsEmptyState({
  hasFilters,
  searchTerm,
  filterStatus,
  filterMethod,
  onClearFilters
}: PaymentsEmptyStateProps) {
  if (hasFilters) {
    const filterDescription = [];
    if (searchTerm) filterDescription.push(`searching for "${searchTerm}"`);
    if (filterStatus !== 'all') filterDescription.push(`filtering by ${filterStatus} status`);
    if (filterMethod !== 'all') filterDescription.push(`filtering by ${filterMethod} method`);
    
    return (
      <EmptyState
        icon="ri-search-line"
        title="No Payments Found"
        description={`No payments match your current filters (${filterDescription.join(' and ')}). Try adjusting your search criteria.`}
        actionLabel="Clear Filters"
        onAction={onClearFilters}
      />
    );
  }

  return (
    <EmptyState
      icon="ri-wallet-3-line"
      title="No Payments Yet"
      description="No payment transactions have been recorded for this gym yet. Payments will appear here once members start making transactions."
    />
  );
}
