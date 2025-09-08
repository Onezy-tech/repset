# Design Document

## Overview

This design creates a streamlined gym registration flow that reduces friction by requiring only essential information upfront, allows completion of optional details later, and gracefully handles authentication by preserving form data during sign-in flow. The solution transforms the current 7-step registration process into a simplified 2-step process with deferred completion.

## Architecture

### Current State Analysis
- **Current Flow**: 7-step wizard (basics, contact, hours, amenities, branding, policies, review)
- **Current Issues**: 
  - All fields required upfront causing abandonment
  - Authentication errors lose form progress
  - No way to complete profile incrementally
- **Current Tech Stack**: Next.js, tRPC, Prisma, Clerk Auth

### Proposed Architecture Changes

```mermaid
graph TD
    A[Landing Page] --> B{User Authenticated?}
    B -->|No| C[Quick Registration Form]
    B -->|Yes| D[Quick Registration Form]
    
    C --> E[Form Submission]
    E --> F{Authentication Required}
    F -->|Yes| G[Preserve Form Data in Session]
    G --> H[Redirect to Sign-In]
    H --> I[Complete Registration After Auth]
    F -->|No| I
    
    D --> I
    I --> J[Gym Created with Minimal Data]
    J --> K[Redirect to Gym Management]
    K --> L[Profile Completion Dashboard]
```

## Components and Interfaces

### 1. Streamlined Registration Form Component

**Location**: `src/components/register/StreamlinedGymRegistrationForm.tsx`

**Purpose**: Replace the current multi-step form with a single-page minimal form

**Key Features**:
- Single page with only essential fields
- Form state preservation during authentication
- Progressive enhancement for optional fields
- Real-time validation

**Required Fields** (Based on Requirements):
- Gym name
- Address (street, city, state, postal code)
- Phone number
- Email address
- Location coordinates (via map picker)

**Optional Fields** (Moved to completion flow):
- Description
- Working hours
- Amenities
- Branding (logo, cover image, gallery)
- Website

### 2. Form State Management

**Interface**: `FormStateManager`
```typescript
interface MinimalGymData {
  name: string;
  address: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  phone: string;
  email: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
}

interface FormStateManager {
  saveFormData(data: MinimalGymData): void;
  getFormData(): MinimalGymData | null;
  clearFormData(): void;
  preserveForAuth(data: MinimalGymData): void;
  restoreAfterAuth(): MinimalGymData | null;
}
```

### 3. Authentication Flow Handler

**Location**: `src/lib/auth-flow-handler.ts`

**Purpose**: Manage form preservation during authentication

**Key Methods**:
- `preserveFormState()`: Save form data to session storage
- `redirectToAuth()`: Redirect with return URL
- `restoreFormState()`: Retrieve and restore form data post-auth
- `completeRegistration()`: Finish gym creation after authentication

### 4. Gym Profile Completion Dashboard

**Location**: `src/components/gym/ProfileCompletionDashboard.tsx`

**Purpose**: Allow admins to complete optional gym information

**Features**:
- Progress indicator showing completion percentage
- Sectioned completion (Description, Hours, Amenities, Branding)
- Save individual sections independently
- Clear calls-to-action for incomplete sections

## Data Models

### Updated Gym Creation Flow

**Minimal Gym Creation** (Phase 1):
```typescript
interface MinimalGymCreationInput {
  name: string;
  address: string; // Concatenated full address
  phone: string;
  email: string;
  latitude: number;
  longitude: number;
  timezone: string; // Auto-detected from coordinates
}
```

**Profile Completion** (Phase 2):
```typescript
interface GymProfileCompletion {
  description?: string;
  workingHours?: WorkingHours[];
  amenities?: string[];
  logoUrl?: string;
  coverImageUrl?: string;
  galleryImages?: GymImage[];
  website?: string;
}
```

### Session Storage Schema

**Form Preservation**:
```typescript
interface PreservedFormData {
  formData: MinimalGymData;
  timestamp: number;
  returnUrl: string;
  sessionId: string;
}
```

## Error Handling

### Authentication Error Recovery

1. **Form Data Preservation**: 
   - Save form data to session storage before auth redirect
   - Include timestamp and session validation
   - Clear data after successful completion or timeout (30 minutes)

2. **Auth Failure Handling**:
   - Restore form data on auth failure
   - Show clear error messages
   - Allow retry without data loss

3. **Network Error Handling**:
   - Implement retry mechanism for form submission
   - Show offline indicators
   - Queue submissions for retry when connection restored

### Validation Strategy

**Client-Side Validation**:
- Real-time field validation
- Address validation with geocoding
- Phone number format validation
- Email format validation

**Server-Side Validation**:
- Duplicate gym name checking
- Address verification
- Rate limiting for submissions

## Testing Strategy

### Unit Tests

1. **Form State Management**:
   - Test form data preservation/restoration
   - Test session storage operations
   - Test data validation functions

2. **Authentication Flow**:
   - Test auth redirect with preserved data
   - Test post-auth restoration
   - Test timeout handling

### Integration Tests

1. **End-to-End Registration Flow**:
   - Test complete registration for authenticated users
   - Test registration with mid-flow authentication
   - Test form data persistence across auth flow

2. **Profile Completion Flow**:
   - Test individual section completion
   - Test progress tracking
   - Test data persistence

### User Experience Tests

1. **Performance Testing**:
   - Form submission under 3 seconds
   - Page load optimization
   - Mobile responsiveness

2. **Accessibility Testing**:
   - Screen reader compatibility
   - Keyboard navigation
   - Color contrast compliance

## Implementation Phases

### Phase 1: Core Streamlined Registration
- Create minimal registration form component
- Implement form state management
- Update gym creation API to accept minimal data
- Add basic validation

### Phase 2: Authentication Flow Integration
- Implement form preservation during auth
- Add auth flow handler
- Update error handling for auth scenarios
- Test auth integration

### Phase 3: Profile Completion Dashboard
- Create completion dashboard component
- Implement sectioned completion
- Add progress tracking
- Update gym management pages

### Phase 4: Enhancement and Optimization
- Add advanced validation
- Implement offline support
- Performance optimization
- Comprehensive testing

## Security Considerations

1. **Form Data Protection**:
   - Encrypt sensitive data in session storage
   - Implement session timeout
   - Validate session integrity

2. **Rate Limiting**:
   - Limit registration attempts per IP
   - Implement CAPTCHA for suspicious activity
   - Monitor for abuse patterns

3. **Data Validation**:
   - Server-side validation for all inputs
   - SQL injection prevention
   - XSS protection for user inputs

## Performance Optimization

1. **Form Loading**:
   - Lazy load map components
   - Optimize bundle size
   - Implement code splitting

2. **Submission Optimization**:
   - Compress form data
   - Implement request deduplication
   - Add submission progress indicators

3. **Caching Strategy**:
   - Cache geocoding results
   - Implement form field suggestions
   - Optimize image uploads for branding