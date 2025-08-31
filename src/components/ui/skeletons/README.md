# Skeleton Loader Components

This directory contains reusable skeleton loader components for the gym management system. These components provide loading states that match the actual component layouts.

## Components

### StaffCardSkeleton
- **Purpose**: Loading state for staff member cards in the GymStaff component
- **Layout**: Matches the staff card layout with avatar, name, role, contact info, employment details, and certifications
- **Usage**: Used in grid layouts (1-3 columns depending on screen size)

### MemberRowSkeleton  
- **Purpose**: Loading state for member rows in the GymMembers component
- **Layout**: Matches the member row layout with avatar, member info, plan details, payment status, and actions
- **Usage**: Used in vertical list layouts with responsive flex arrangements

### PlanCardSkeleton
- **Purpose**: Loading state for membership plan cards in the GymPlans component  
- **Layout**: Matches the plan card layout with header, description, benefits, stats, and footer
- **Usage**: Used in grid layouts (1-3 columns depending on screen size)

### StatCardSkeleton
- **Purpose**: Loading state for statistics cards used across all gym components
- **Layout**: Simple layout with icon placeholder and two text lines for value and label
- **Usage**: Used in 2-4 column grids for displaying statistics

## Features

- **Consistent Styling**: All skeletons use the same color scheme and styling as the actual components
- **Responsive Design**: Skeletons adapt to different screen sizes just like the real components
- **Smooth Animation**: Uses CSS `animate-pulse` for a smooth loading effect
- **Proper Spacing**: Maintains the same spacing and proportions as actual content

## Usage Example

```tsx
import { StaffCardSkeleton, StatCardSkeleton } from '@/components/ui/skeletons';

// Show skeleton loaders while data is loading
{isLoading ? (
  <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
    {Array.from({ length: 6 }).map((_, index) => (
      <StaffCardSkeleton key={index} />
    ))}
  </div>
) : (
  // Render actual data
  staffMembers.map(member => <StaffCard key={member.id} member={member} />)
)}
```

## Design Principles

1. **Match Real Content**: Each skeleton closely matches the structure and dimensions of the actual component
2. **Performance**: Lightweight components that don't impact loading performance
3. **Accessibility**: Proper semantic structure for screen readers
4. **Consistency**: Uniform appearance across all skeleton components
5. **Maintainability**: Easy to update when component layouts change

## Testing

Use the `SkeletonTest.tsx` component to preview all skeleton loaders:

```tsx
import SkeletonTest from '@/components/ui/skeletons/SkeletonTest';

// Render in development to test all skeletons
<SkeletonTest />
```