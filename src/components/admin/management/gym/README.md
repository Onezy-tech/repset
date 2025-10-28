# Gym Management Components

This directory contains the gym management components including loading skeletons.

## Components

### GymsPage
The main gym management page component that displays gym information, settings, and analytics.

### GymsPageSkeleton
A comprehensive loading skeleton that matches the full GymsPage layout. Automatically shown when:
- Loading gym data
- Loading permissions
- Loading user gyms

### GymSectionSkeleton
Section-specific loading skeletons for individual parts of the gym page:
- `info` - Basic gym information form
- `amenities` - Gym amenities grid
- `gallery` - Image gallery grid
- `schedule` - Working hours schedule
- `staff` - Staff management table
- `plans` - Membership plans grid
- `members` - Members list
- `analytics` - Analytics charts and stats

## Usage

```tsx
import { GymsPage, GymsPageSkeleton, GymSectionSkeleton } from "@/components/admin/management/gym";

// Full page loading
if (isLoading) {
  return <GymsPageSkeleton />;
}

// Section-specific loading
if (isSectionLoading) {
  return <GymSectionSkeleton section="staff" />;
}

// Normal page
return <GymsPage gymId={gymId} />;
```

## Features

- Smooth animations with Framer Motion
- Responsive design matching the actual components
- Dark theme compatible
- Proper loading states for all data dependencies
- Section-specific skeletons for granular loading states