# Design Document

## Overview

The staff invitation modal will be redesigned to integrate with the existing backend API infrastructure, following the same patterns as the InviteMemberModal. The implementation will replace mock data with real API calls, implement proper error handling, and ensure consistent user experience across the application.

## Architecture

### Component Structure
```
InviteStaffModal
├── API Integration Layer (tRPC hooks)
├── Form State Management (React useState)
├── Validation Logic
├── Multi-step Wizard UI
└── Success/Error Handling
```

### API Integration Points
- `api.gym.my.getMyGyms` - Fetch user's gyms
- `api.user.getAdminProfile` - Get admin profile for invitation
- `api.gym.staffInvites.createStaffInvite` - Send staff invitation
- `api.gym.staff.getStaff` - Fetch staff data for dashboard (new requirement)
- `api.invitation.acceptInvitation` - Accept staff invitation (mirrors member logic)

### State Management
The component will manage multiple state layers:
- Form data state (contact, assignment, role, employment details)
- UI state (current step, loading, success)
- Error state (validation errors, API errors)
- Modal state (open/close, reset on close)

## Components and Interfaces

### InviteStaffModal Component

#### Props Interface
```typescript
interface InviteStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void; // Callback to refresh parent data
}
```

#### Form Data Interface
```typescript
interface StaffFormData {
  name: string;
  email: string;
  phone: string;
  gymId: string;
  role: 'STAFF' | 'ADMIN';
  roleDefinitionId: string; // Will be mapped to role name for API
  startDate: string;
  salary: number;
  includeEmploymentDetails: boolean;
}
```

#### API Integration Hooks
```typescript
// Fetch user's gyms
const { data: gymsData, isLoading: gymsLoading } = 
  api.gym.my.getMyGyms.useQuery(undefined, { enabled: isOpen && !!user });

// Get admin profile
const { data: adminProfile } = api.user.getAdminProfile.useQuery(undefined, {
  enabled: isOpen && !!user,
});

// Create staff invite mutation
const createStaffInviteMutation = api.gym.staffInvites.createStaffInvite.useMutation({
  onSuccess: (data) => {
    // Handle success
  },
  onError: (error) => {
    // Handle error
  }
});
```

### Staff Dashboard Integration

#### Staff Data Fetching
```typescript
// In AdminDashboard or Staff component
const { data: staffData, isLoading, refetch } = 
  api.gym.staff.getStaff.useQuery({ gymId: selectedGymId });
```

## Data Models

### Staff Invite Request Model
```typescript
interface CreateStaffInviteRequest {
  gymId: string;
  name: string;
  email: string;
  phone: string;
  role: GymRole; // 'STAFF' | 'ADMIN'
  startDate: Date;
  salary: number;
  invitedByAdminProfileId: string;
}
```

### Staff Profile Creation Logic
Following the member invitation pattern:

1. **During Invitation Creation:**
   - Create staff invite record with pending status
   - Generate temporary Clerk user ID placeholder
   - Create staff profile with temp Clerk ID
   - Send email invitation with unique token

2. **During Invitation Acceptance:**
   - User signs up/logs in with Clerk
   - System validates invitation token
   - Updates staff profile with actual Clerk user ID
   - Activates staff account and permissions
   - Removes temporary placeholder data

```typescript
// Staff profile creation during invite (mirrors member logic)
interface StaffProfileCreation {
  tempClerkId: string; // Temporary placeholder
  gymId: string;
  role: GymRole;
  startDate: Date;
  salary?: number;
  inviteId: string; // Link to staff invite
}

// Staff profile update during acceptance
interface StaffProfileUpdate {
  actualClerkId: string; // Real Clerk user ID
  inviteId: string;
  activationDate: Date;
}
```

### Staff Data Response Model
```typescript
interface StaffMember {
  id: string;
  user: {
    name: string;
    email: string;
    phone?: string;
  };
  role: GymRole;
  startDate: Date;
  salary?: number;
  status: 'ACTIVE' | 'PENDING' | 'INACTIVE';
}
```

## Error Handling

### Validation Errors
- Client-side validation for required fields
- Email format validation
- Phone number format validation
- Salary validation when employment details are included

### API Error Handling
- Network errors with retry mechanisms
- Validation errors from backend
- Duplicate email handling
- Permission errors
- Toast notifications for user feedback

### Error Display Strategy
```typescript
// Toast notifications for API errors
toast.error("Failed to send invitation", {
  description: error.message,
  duration: 5000,
});

// Inline validation errors
{errors.email && (
  <p className="text-red-400 text-sm mt-1">{errors.email}</p>
)}
```

## Testing Strategy

### Unit Testing
- Form validation logic
- API integration hooks
- Error handling scenarios
- State management

### Integration Testing
- End-to-end invitation flow
- API error scenarios
- Success state handling
- Modal lifecycle

### User Acceptance Testing
- Multi-step form navigation
- Data persistence across steps
- Email invitation delivery
- Dashboard data refresh

## Implementation Phases

### Phase 1: Backend Service Integration
1. Review and understand member invitation flow
2. Ensure staff invitation services mirror member logic
3. Implement staff profile creation with temp Clerk ID
4. Implement staff invitation acceptance flow
5. Test staff profile update mechanism

### Phase 2: Modal API Integration
1. Replace mock data with real API calls
2. Implement tRPC hooks for data fetching
3. Add proper loading states
4. Implement basic error handling
5. Follow member invitation modal patterns

### Phase 3: Form Enhancement
1. Update form validation to match backend requirements
2. Implement proper state management
3. Add keyboard navigation
4. Enhance accessibility
5. Mirror member modal UX patterns

### Phase 4: Dashboard Integration
1. Update staff dashboard with real data
2. Implement data refresh after invitation
3. Add pending invitations display
4. Show staff profiles with proper status
5. Implement staff management actions

### Phase 5: Invitation Acceptance Flow
1. Ensure staff invitation acceptance page works
2. Test Clerk ID update mechanism
3. Verify staff profile activation
4. Test permission assignment
5. Validate email notification flow

### Phase 6: Polish and Testing
1. Add comprehensive error handling
2. Implement toast notifications
3. Add loading animations
4. Test end-to-end invitation flow
5. Comprehensive testing of both invite and accept flows

## Security Considerations

### Input Validation
- Sanitize all user inputs
- Validate email formats
- Prevent XSS attacks
- Rate limiting for API calls

### Authorization
- Verify admin permissions
- Validate gym access rights
- Secure invitation token generation
- Proper session management

## Performance Considerations

### API Optimization
- Efficient data fetching with proper caching
- Debounced validation
- Optimistic updates where appropriate
- Proper error boundaries

### UI Performance
- Lazy loading for large datasets
- Virtualization for long lists
- Optimized re-renders
- Proper memoization