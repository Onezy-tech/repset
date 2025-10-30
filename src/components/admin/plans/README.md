# Plans Management Components

This directory contains the new UI/UX components for the gym plans management system.

## Components

### PlansHeader
- Displays gym information and KPIs (total plans, active subscriptions, MRR)
- Contains the "Create Plan" button
- Shows gym selector (currently simplified)

### PlansFilters
- Search functionality for plans
- Filter options (duration, price range, status, etc.)
- Sort options
- View mode toggle (grid/table)
- Quick filter buttons

### PlansGrid
- Grid view of plans with cards
- Plan selection functionality
- Individual plan actions (edit, view details)
- Responsive design

### PlansTable
- Table view of plans
- Sortable columns
- Bulk selection
- Compact view for more data

### CreatePlanModal
- Modal for creating new plans
- Currently redirects to existing plan creation page
- Can be extended with inline creation form

### PlanDetailDrawer
- Side drawer for viewing plan details
- Tabbed interface (Overview, Subscriptions, Analytics, Settings)
- Plan editing and management actions

### BulkActionsBar
- Appears when plans are selected
- Bulk operations (export, archive, delete)
- Confirmation dialogs

## Features

- **Modern UI**: Dark theme with glassmorphism effects
- **Responsive**: Works on all screen sizes
- **Animations**: Smooth transitions using Framer Motion
- **Accessibility**: Proper ARIA labels and keyboard navigation
- **Search & Filter**: Advanced filtering and search capabilities
- **Bulk Operations**: Select multiple plans for batch operations
- **Real-time Updates**: Integrates with existing TRPC API

## Integration

The components integrate with the existing:
- TRPC API endpoints (`api.gym.plans.*`)
- Type definitions from `@/types/types`
- Routing system for navigation
- Authentication and permissions

## Usage

```tsx
import { PlansHeader, PlansGrid, PlansTable } from '@/components/admin/plans';

// The main page component handles state management and coordinates all components
```

## Styling

- Uses Tailwind CSS for styling
- Remix Icons for iconography
- Custom CSS variables for theming
- Responsive breakpoints for mobile/tablet/desktop