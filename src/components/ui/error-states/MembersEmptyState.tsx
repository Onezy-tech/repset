"use client";

import EmptyState from './EmptyState';

interface MembersEmptyStateProps {
  hasFilters: boolean;
  searchTerm: string;
  filterStatus: string;
  onClearFilters: () => void;
  onAddMember?: () => void;
}

export default function MembersEmptyState({
  hasFilters,
  searchTerm,
  filterStatus,
  onClearFilters,
  onAddMember
}: MembersEmptyStateProps) {
  if (hasFilters) {
    const filterDescription = [];
    if (searchTerm) filterDescription.push(`searching for "${searchTerm}"`);
    if (filterStatus !== 'all') filterDescription.push(`filtering by ${filterStatus} status`);
    
    return (
      <EmptyState
        icon="ri-user-search-line"
        title="No Members Found"
        description={`No members match your current filters (${filterDescription.join(' and ')}). Try adjusting your search criteria.`}
        actionLabel="Clear Filters"
        onAction={onClearFilters}
        secondaryActionLabel="Add Member"
        onSecondaryAction={onAddMember}
      />
    );
  }

  return (
    <EmptyState
      icon="ri-user-add-line"
      title="No Members Yet"
      description="Your gym doesn't have any members yet. Start growing your community by adding your first member."
      actionLabel="Add First Member"
      onAction={onAddMember}
    />
  );
}
