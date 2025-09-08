# Gym Switching Functionality

This directory contains components and utilities for handling users who have access to multiple gyms.

## Components

### GymSelector
A full-page component that displays all available gyms for a user to choose from.
- Used when a user has multiple gyms and needs to select one
- Accessible at `/gym/select`
- Stores the selected gym in localStorage for future visits

### GymSwitcher
A dropdown component that allows users to switch between gyms from the header.
- Only shows when user has access to multiple gyms
- Integrated into the UnifiedHeader component
- Shows current gym status and user's role

### GymSwitcherWrapper
A client-side wrapper that fetches user gyms and renders the GymSwitcher.
- Handles loading states and error handling
- Automatically hides if user has only one gym

## Usage

### Automatic Redirection
The redirect logic in `/redirect` automatically:
1. Checks if user is a super admin
2. Extracts all gyms the user has access to
3. If multiple gyms: redirects to `/gym/select`
4. If single gym: redirects directly to appropriate dashboard
5. If no gyms: redirects to gym registration or explore page

### Force Gym Selection
You can force the gym selection page by adding a query parameter:
```
/redirect?select=true
```

### Manual Integration
To add gym switching to any component:

```tsx
import GymSwitcherWrapper from "@/components/gym/GymSwitcherWrapper";

// In your component
<GymSwitcherWrapper currentGymId={gymId} currentGymName={gymName} />
```

## Data Flow

1. **Server-side**: `getUserProfilesAndRoles()` fetches comprehensive user data
2. **Extraction**: `extractAllUserGyms()` processes the data into a unified format
3. **Client-side**: `useUserGyms()` hook provides gym data to components
4. **Storage**: Selected gym is stored in localStorage as `lastSelectedGym`

## Gym Access Hierarchy

Users can have access to gyms through multiple roles:

1. **Admin Profile**: Created or managed gyms (highest priority)
2. **Staff Profile**: Assigned staff roles
3. **Member Profile**: Active subscriptions
4. **User Roles**: Direct role assignments (fallback)

## URL Structure

- Admin: `/{gymId}/admin/dashboard`
- Staff: `/{gymId}/staff/dashboard`
- Member: `/{gymId}/member/me/dashboard`

## Features

- **Smart Sorting**: Active gyms first, then by role priority (Admin > Staff > Member)
- **Status Indicators**: Visual indicators for gym status (Active, Pending, Suspended)
- **Role Badges**: Clear indication of user's role in each gym
- **Responsive Design**: Works on mobile and desktop
- **Persistence**: Remembers last selected gym
- **Loading States**: Proper loading and error handling
- **Accessibility**: Keyboard navigation and screen reader support

## Files

- `GymSelector.tsx` - Full-page gym selection interface
- `GymSwitcher.tsx` - Header dropdown for gym switching
- `GymSwitcherWrapper.tsx` - Client-side wrapper with data fetching
- `../lib/gymUtils.ts` - Utility functions for gym data processing
- `../lib/actions/gymActions.ts` - Server actions for gym data
- `../hooks/useUserGyms.ts` - React hook for gym data
- `../app/(main)/gym/select/page.tsx` - Gym selection page
- `../app/(main)/redirect/page.tsx` - Updated redirect logic