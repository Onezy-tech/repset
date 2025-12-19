"use client";

import EmptyState from './EmptyState';

interface StaffEmptyStateProps {
  hasFilters: boolean;
  searchTerm: string;
  filterRole: string;
  onClearFilters: () => void;
  onInviteStaff?: () => void;
}

export default function StaffEmptyState({
  hasFilters,
  searchTerm,
  filterRole,
  onClearFilters,
  onInviteStaff
}: StaffEmptyStateProps) {
  if (hasFilters) {
    const filterDescription = [];
    if (searchTerm) filterDescription.push(`searching for "${searchTerm}"`);
    if (filterRole !== 'all') filterDescription.push(`filtering by ${filterRole} role`);
    
    return (
      <EmptyState
        icon="ri-user-search-line"
        title="No Staff Found"
        description={`No staff members match your current filters (${filterDescription.join(' and ')}). Try adjusting your search criteria.`}
        actionLabel="Clear Filters"
        onAction={onClearFilters}
        secondaryActionLabel="Invite Staff"
        onSecondaryAction={onInviteStaff}
      />
    );
  }

  return (
    <EmptyState
      icon="ri-team-line"
      title="No Staff Members Yet"
      description="Your gym doesn't have any staff members yet. Start by inviting your first team member to help manage your gym."
      actionLabel="Invite First Staff Member"
      onAction={onInviteStaff}
    />
  );
}
