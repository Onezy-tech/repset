# Unified Sidebar & Header Components Migration Guide

## Overview

We have consolidated multiple sidebar components (`AdminSidebar`, `SuperAdminSidebar`, `UserSidebar`) and header components (`AdminHeader`, `SuperAdminHeader`) into unified components with role-based rendering. This reduces code duplication and provides a consistent UI experience across all user roles.

## Key Changes

### 1. New Components Created

**Sidebar Components:**
- **`UnifiedSidebar`** (`src/components/ui/UnifiedSidebar.tsx`)
  - Single sidebar component that handles all roles
  - Supports: `superadmin`, `admin`, `staff`, `member`
  - Role-specific navigation and styling

- **`AutoSidebar`** (`src/components/ui/AutoSidebar.tsx`)
  - Convenience wrapper that auto-detects role from URL
  - Uses `useSidebarContext` hook for automatic detection

**Header Components:**
- **`UnifiedHeader`** (`src/components/ui/UnifiedHeader.tsx`)
  - Single header component that handles all roles
  - Role-specific branding, notifications, and quick actions
  - Unified command palette with role-appropriate routes

- **`AutoHeader`** (`src/components/ui/AutoHeader.tsx`)
  - Convenience wrapper that auto-detects role from URL
  - Uses same context detection as AutoSidebar

**Shared Hook:**
- **`useSidebarContext`** (`src/hooks/useSidebarContext.ts`)
  - Hook that determines user role and context from pathname
  - Returns role, gymId, and userId based on URL structure

### 2. Updated Layout Files

All layout files have been updated to use the new unified components:

- `src/app/superadmin/layout.tsx` → Uses `UnifiedSidebar` and `UnifiedHeader` with `role="superadmin"`
- `src/app/[gymId]/layout.tsx` → Uses `UnifiedSidebar` and `UnifiedHeader` with `role="admin"`
- `src/app/[gymId]/staff/layout.tsx` → Uses `UnifiedSidebar` and `UnifiedHeader` with `role="staff"`
- `src/app/[gymId]/member/me/layout.tsx` → Uses `UnifiedSidebar` and `UnifiedHeader` with `role="member"`

## Component Features

### Unified Sidebar Features

**Role-Based Navigation:**

Each role gets specific navigation items:

**SuperAdmin:**
- Platform Analytics, User Management, Gym Management, System Settings, etc.
- Maintains the original SuperAdmin styling with flat navigation

**Admin:**
- Gym Management, Members, Staff, Classes, Equipment, Plans, etc.
- Grouped navigation with collapsible sections

**Staff:**
- Daily Operations, Members, Classes, Attendance, Training, Support
- Focused on day-to-day gym operations

**Member:**
- My Fitness, Gym Activities, Account
- Personal dashboard and gym services

**Responsive Features:**
- **Mobile Support:** Top bar with hamburger menu for mobile devices
- **Collapsible:** Desktop sidebar can be collapsed/expanded
- **Keyboard Shortcut:** Ctrl/Cmd + B to toggle collapse
- **Persistent State:** Collapse state saved per role in localStorage
- **Tooltips:** When collapsed, hover shows item labels

### Unified Header Features

**Role-Based Branding:**
- SuperAdmin: "Super Admin" with platform focus
- Admin: "Admin Dashboard" with gym management context
- Staff: "Staff Panel" with daily operations focus
- Member: "Member Portal" with fitness journey context

**Quick Actions:**
- **Search/Command Palette:** Ctrl/Cmd + K shortcut, role-specific routes
- **Notifications:** Role-specific notification content and styling
- **Quick Links:** Contextual actions (tickets, settings, support)

**Command Palette:**
- Role-specific search suggestions
- Navigation shortcuts
- Current page indicator

**User Authentication:**
- SuperAdmin: Full user info display with avatar
- Other roles: Clean avatar integration
- Responsive design for mobile/desktop

### Styling

- Uses CSS variables for theming consistency
- Maintains role-specific branding and colors
- Active state indicators with accent bars
- Smooth transitions and hover effects

## Usage Examples

### Manual Usage (Recommended for Layouts)

```tsx
// Sidebar and Header for specific roles with known context
<UnifiedSidebar role="admin" gymId={gymId} />
<UnifiedHeader role="admin" gymId={gymId} />

<UnifiedSidebar role="staff" gymId={gymId} />
<UnifiedHeader role="staff" gymId={gymId} />

<UnifiedSidebar role="member" gymId={gymId} userId={userId} />
<UnifiedHeader role="member" gymId={gymId} userId={userId} />

<UnifiedSidebar role="superadmin" />
<UnifiedHeader role="superadmin" />
```

### Auto-Detection Usage

```tsx
// Automatically detects role from URL
<AutoSidebar />
<AutoHeader />
```

## Migration Benefits

1. **Reduced Code Duplication:** Single components instead of multiple role-specific components
2. **Consistent UX:** Same interaction patterns across all roles
3. **Easier Maintenance:** One component to update for sidebar/header features
4. **Type Safety:** TypeScript interfaces ensure proper role/context passing
5. **Performance:** Single components with conditional rendering vs multiple components
6. **Unified Command Palette:** Consistent search experience across roles
7. **Cohesive Branding:** Consistent theming and styling patterns

## URL Structure Mapping

The sidebar automatically detects roles based on URL patterns:

- `/superadmin/*` → SuperAdmin role
- `/{gymId}/admin/*` → Admin role  
- `/{gymId}/staff/*` → Staff role
- `/{gymId}/member/{userId}/*` → Member role

## Cleanup Opportunities

The following components can now be removed (after ensuring no other usage):

**Sidebar Components:**
- `src/components/admin/AdminSidebar.tsx`
- `src/components/superadmin/SuperAdminSidebar.tsx`
- `src/components/user/UserSidebar.tsx`

**Header Components:**
- `src/components/admin/AdminHeader.tsx`
- `src/components/superadmin/SuperAdminHeader.tsx`

⚠️ **Note:** Before removing these files, search the codebase to ensure no other components or tests are importing them.

## Future Enhancements

1. **Permission-Based Navigation:** Could extend to show/hide nav items based on specific user permissions
2. **Dynamic Navigation:** Could fetch navigation items from an API/database
3. **Customizable Branding:** Could support gym-specific branding/colors
4. **Analytics Integration:** Could track sidebar/header usage patterns
5. **Enhanced Command Palette:** Could include member search, class booking, etc.
6. **Real-time Notifications:** Could integrate with WebSocket for live updates

## Testing

When testing the new unified components:

**Sidebar Testing:**
1. Verify navigation works correctly for each role
2. Test mobile responsiveness 
3. Verify collapse/expand functionality
4. Check that active states highlight correctly
5. Ensure keyboard shortcuts work
6. Test localStorage persistence across sessions

**Header Testing:**
1. Verify command palette works for each role (Ctrl/Cmd + K)
2. Test role-specific quick actions and notifications
3. Verify responsive behavior on mobile/desktop
4. Check user authentication integration
5. Test navigation shortcuts and search functionality
6. Ensure proper role-specific branding displays
