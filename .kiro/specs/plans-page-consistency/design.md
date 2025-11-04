# Design Document

## Overview

This design document outlines the architecture and implementation approach for unifying the standalone plans management page with the gym-specific plans component. The solution will create a consistent user experience by adopting the modern card-based design from GymPlans while enhancing the CreatePlanModal to support create, edit, and view operations.

## Architecture

### Component Hierarchy

```
Plans Management System
├── PlansContent (Enhanced)
│   ├── PlansHeader (Stats Integration)
│   ├── PlansFilters (Visual Consistency)
│   ├── PlansGrid/Table (Card-based Design)
│   └── CreatePlanModal (Multi-mode Support)
└── GymPlans Component (Action Button Fixes)
    ├── Plan Cards (Functional Buttons)
    └── CreatePlanModal (Shared Component)
```

### Data Flow

```mermaid
graph TD
    A[Plans Page] --> B[PlansContent Component]
    B --> C[Stats Calculation]
    B --> D[Plans Display]
    B --> E[CreatePlanModal]
    
    F[GymPlans Component] --> G[Plan Cards]
    G --> H[Action Buttons]
    H --> E
    
    E --> I[Create Mode]
    E --> J[Edit Mode]
    E --> K[View Mode]
    
    I --> L[Plan Creation]
    J --> M[Plan Updates]
    K --> N[Plan Details Display]
```

## Components and Interfaces

### 1. Enhanced CreatePlanModal

The CreatePlanModal will be enhanced to support three distinct modes:

#### Interface Definition
```typescript
interface CreatePlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  gymId?: string;
  planId?: string;
  mode: 'create' | 'edit' | 'view';
  onPlanCreated?: () => void;
  onPlanUpdated?: () => void;
}

interface PlanFormData {
  gymId: string;
  name: string;
  durationDays: number;
  price: number;
  currency: string;
  description: string;
  benefits: string[];
  refundPolicy: string;
}
```

#### Mode-Specific Behavior
- **Create Mode**: Empty form, all fields editable, "Create Plan" action
- **Edit Mode**: Pre-populated form, all fields editable, "Update Plan" action
- **View Mode**: Pre-populated form, all fields read-only, detailed information display

### 2. Unified PlansContent Component

The PlansContent component will be restructured to match the GymPlans design:

#### Stats Dashboard Integration
```typescript
interface PlanStats {
  totalRevenue: number;
  activeSubscriptions: number;
  averageRevenue: number;
  topPlan: string;
}
```

#### Card-Based Display
- Adopt the same card layout as GymPlans
- Include popular badges, benefits preview, and action buttons
- Maintain responsive grid layout with proper spacing

### 3. Action Button Implementation

Both PlansContent and GymPlans will use consistent action buttons:

#### Button Configuration
```typescript
interface PlanActionButtons {
  onEdit: (planId: string) => void;
  onView: (planId: string) => void;
  onDelete?: (planId: string) => void;
}
```

## Data Models

### Plan Data Structure
```typescript
interface GymPlan {
  id: string;
  name: string;
  price: number;
  durationDays: number;
  description: string;
  benefits: string[];
  activeSubscriptions: number;
  totalRevenue: number;
  isPopular: boolean;
  createdAt: string;
  updatedAt: string;
  gymId: string;
}
```

### Statistics Calculation
```typescript
interface PlansStatistics {
  totalPlans: number;
  totalRevenue: number;
  totalActiveSubscriptions: number;
  averageRevenue: number;
  topPerformingPlan: GymPlan | null;
}
```

## Error Handling

### Error States
1. **Loading States**: Skeleton loaders for cards and stats
2. **Empty States**: Consistent empty state design across components
3. **Error States**: Network errors, validation errors, and operation failures
4. **Modal Errors**: Form validation and submission error handling

### Error Recovery
- Retry mechanisms for failed API calls
- Graceful degradation when partial data is available
- User-friendly error messages with actionable guidance

## Testing Strategy

### Unit Tests
- CreatePlanModal mode switching logic
- Statistics calculation functions
- Form validation and submission
- Action button event handling

### Integration Tests
- Modal opening/closing from different components
- Data flow between components
- API integration and error handling
- Cross-component state management

### Visual Regression Tests
- Card layout consistency
- Modal appearance in different modes
- Responsive design behavior
- Animation and transition smoothness

## Implementation Phases

### Phase 1: CreatePlanModal Enhancement
1. Add mode prop and conditional rendering
2. Implement edit mode with data pre-population
3. Add view mode with read-only display
4. Update API integration for edit operations

### Phase 2: PlansContent Redesign
1. Implement stats dashboard
2. Convert table/grid to card-based layout
3. Add action buttons to cards
4. Integrate enhanced CreatePlanModal

### Phase 3: GymPlans Action Buttons
1. Fix non-functional edit/view buttons
2. Integrate with enhanced CreatePlanModal
3. Ensure consistent behavior across components
4. Add proper event handling and state management

### Phase 4: Visual Consistency
1. Apply consistent styling and animations
2. Implement responsive design improvements
3. Add loading and error states
4. Perform cross-browser testing

## Technical Considerations

### Performance Optimizations
- Lazy loading of modal content
- Memoization of statistics calculations
- Efficient re-rendering with React.memo
- Optimistic updates for better UX

### Accessibility
- Proper ARIA labels and roles
- Keyboard navigation support
- Screen reader compatibility
- Focus management in modals

### Browser Compatibility
- Modern browser support (Chrome, Firefox, Safari, Edge)
- Responsive design for mobile devices
- Progressive enhancement approach
- Fallback handling for older browsers

## Security Considerations

### Data Validation
- Client-side form validation
- Server-side validation enforcement
- Input sanitization and XSS prevention
- CSRF protection for form submissions

### Authorization
- Role-based access control
- Plan ownership verification
- Gym membership validation
- Secure API endpoint access

## Monitoring and Analytics

### Performance Metrics
- Modal load times
- API response times
- User interaction tracking
- Error rate monitoring

### User Experience Metrics
- Modal completion rates
- Feature usage statistics
- User flow analysis
- Conversion tracking