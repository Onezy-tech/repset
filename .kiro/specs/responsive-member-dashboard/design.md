# Design Document

## Overview

The responsive member dashboard will be built as a comprehensive fitness portal that adapts seamlessly across all device sizes. The design emphasizes mobile-first responsive principles, modular component architecture, and rich micro interactions to create an engaging user experience. The dashboard will integrate with existing TRPC routes and maintain consistency with the current design system while introducing enhanced responsiveness and interactivity.

## Architecture

### Component Hierarchy

```
MemberDashboardPage
├── MemberLayout (responsive wrapper)
│   ├── MemberHeader (responsive header with mobile optimizations)
│   └── Dashboard Content Grid
│       ├── Primary Content Column (xl:col-span-8)
│       │   ├── SubscriptionCard
│       │   ├── TodayGlance
│       │   ├── ProgressSection
│       │   ├── ClassesSchedule
│       │   └── PaymentsSection
│       └── Secondary Content Column (xl:col-span-4)
│           ├── QuickActions
│           ├── SupportSection
│           ├── MemberStats
│           └── Achievements
```

### Responsive Breakpoints

- **Mobile**: `< 768px` - Single column layout, collapsed sidebar, touch-optimized interactions
- **Tablet**: `768px - 1024px` - Adaptive two-column layout, condensed sidebar
- **Desktop**: `> 1024px` - Full multi-column layout, expanded sidebar
- **Large Desktop**: `> 1440px` - Enhanced spacing and larger content areas

### Layout Strategy

- **CSS Grid**: Primary layout system for responsive dashboard grid
- **Flexbox**: Component-level layouts and alignment
- **Container Queries**: Component-specific responsive behavior
- **Dynamic Units**: `rem`, `em`, `vw`, `vh`, `clamp()` for fluid scaling

## Components and Interfaces

### Core Interfaces

```typescript
interface GymSubscription {
  id: string;
  gymId: string;
  planId: string;
  status: 'ACTIVE' | 'INACTIVE' | 'EXPIRED' | 'CANCELLED';
  startDate: string;
  currentPeriodEnd: string;
  nextBillingAt: string;
  plan: {
    name: string;
    price: number;
    currency: string;
    durationDays: number;
    features: string[];
  };
  gym: {
    name: string;
    slug: string;
  };
}

interface WorkoutRoutine {
  id: string;
  name: string;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'PENDING';
  version: string;
  items: WorkoutRoutineItem[];
  description: string;
  duration: number;
  category: string;
  completedItems: number;
  lastWorkout: string;
  exercises: string[];
}

interface ClassItem {
  id: string;
  title: string;
  instructor: {
    name: string;
    avatar: string;
  };
  time: string;
  date: string;
  capacity: {
    current: number;
    max: number;
  };
  status: 'ACTIVE' | 'FULL' | 'CANCELLED';
  registered: boolean;
  difficulty: 'Low' | 'Medium' | 'High';
  category: string;
}

interface PaymentTransaction {
  id: string;
  amount: number;
  currency: string;
  status: 'CAPTURED' | 'PENDING' | 'FAILED' | 'REFUNDED';
  provider: string;
  providerId: string;
  date: string;
  planName: string;
  receiptUrl: string;
  description: string;
}

interface SupportTicket {
  id: string;
  title: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  createdAt: string;
  lastMessage: string;
  messageCount: number;
}
```

### Component Specifications

#### 1. MemberLayout
- **Purpose**: Responsive wrapper with sidebar and header integration
- **Responsive Behavior**: 
  - Mobile: Full-width with collapsed sidebar
  - Tablet: Adaptive margins and padding
  - Desktop: Fixed sidebar with content area
- **Micro Interactions**: Smooth layout transitions on breakpoint changes

#### 2. SubscriptionCard
- **Purpose**: Display subscription status and details
- **Responsive Features**:
  - Mobile: Stacked layout for subscription info
  - Tablet: Two-column grid for dates
  - Desktop: Three-column grid with enhanced spacing
- **Micro Interactions**:
  - Animated progress bar for subscription period
  - Hover effects on action buttons
  - Status badge color transitions

#### 3. TodayGlance
- **Purpose**: Quick overview of daily activities
- **Responsive Layout**:
  - Mobile: Single column cards
  - Tablet: Two-column grid
  - Desktop: Three-column grid
- **Micro Interactions**:
  - Card hover animations with subtle lift
  - Notification badge pulse animation
  - Smooth transitions between states

#### 4. ProgressSection
- **Purpose**: Tabbed interface for tracking progress
- **Responsive Charts**:
  - Mobile: Simplified chart views with touch interactions
  - Tablet: Medium-sized charts with hover tooltips
  - Desktop: Full-featured charts with detailed tooltips
- **Micro Interactions**:
  - Tab switching animations
  - Chart data point hover effects
  - Progress bar animations with easing

#### 5. ClassesSchedule
- **Purpose**: Class booking and schedule management
- **Responsive Views**:
  - Mobile: List view with touch-friendly buttons
  - Tablet: Enhanced list with instructor avatars
  - Desktop: Full list with calendar view option
- **Micro Interactions**:
  - Registration button state animations
  - Capacity bar fill animations
  - Instructor avatar hover effects

#### 6. PaymentsSection
- **Purpose**: Payment history and transaction management
- **Responsive Table**:
  - Mobile: Card-based layout for transactions
  - Tablet: Condensed table with horizontal scroll
  - Desktop: Full table with all columns visible
- **Micro Interactions**:
  - Status indicator animations
  - Row hover effects
  - Action button feedback

#### 7. QuickActions
- **Purpose**: Fast access to common member actions
- **Responsive Grid**:
  - Mobile: Two-column grid with larger touch targets
  - Tablet: Three-column grid
  - Desktop: Single column with enhanced spacing
- **Micro Interactions**:
  - Button press animations with scale effect
  - Icon rotation on hover
  - Success feedback animations

#### 8. SupportSection
- **Purpose**: Help and support ticket management
- **Responsive Modals**:
  - Mobile: Full-screen modals
  - Tablet: Centered modals with backdrop
  - Desktop: Positioned modals with animations
- **Micro Interactions**:
  - Modal entrance/exit animations
  - Form validation feedback
  - Live chat status indicators

## Data Models

### TRPC Integration Points

```typescript
// Subscription data
const subscription = trpc.member.subscription.useQuery({ gymId });

// Today's activities
const todayData = trpc.member.today.useQuery({ gymId });

// Progress tracking
const measurements = trpc.member.measurements.useQuery({ gymId });
const workouts = trpc.member.workouts.useQuery({ gymId });
const dietPlans = trpc.member.diet.useQuery({ gymId });

// Classes and schedule
const classes = trpc.member.classes.useQuery({ gymId });

// Payment history
const payments = trpc.member.payments.useQuery({ gymId });

// Support tickets
const tickets = trpc.member.support.useQuery({ gymId });
```

### State Management

- **Local State**: Component-specific UI state (modals, tabs, forms)
- **Server State**: TRPC queries with React Query caching
- **Form State**: React Hook Form for complex forms
- **Animation State**: Framer Motion variants and controls

## Error Handling

### Error Boundaries
- Component-level error boundaries for graceful degradation
- Fallback UI components for failed data loads
- Retry mechanisms for failed TRPC queries

### Loading States
- Skeleton loaders for initial data loading
- Progressive loading for large datasets
- Optimistic updates for user actions

### Validation
- Client-side form validation with real-time feedback
- Server-side validation through TRPC procedures
- Type-safe validation using Zod schemas

## Testing Strategy

### Unit Testing
- Component testing with React Testing Library
- Hook testing for custom hooks
- Utility function testing

### Integration Testing
- TRPC route testing with mock data
- Component integration with data fetching
- Responsive behavior testing across breakpoints

### E2E Testing
- Critical user flows (subscription management, class booking)
- Cross-device testing for responsive behavior
- Accessibility testing with screen readers

### Performance Testing
- Bundle size analysis
- Runtime performance profiling
- Mobile performance optimization

## Accessibility Considerations

### WCAG Compliance
- Semantic HTML structure
- Proper ARIA labels and roles
- Keyboard navigation support
- Screen reader compatibility

### Responsive Accessibility
- Touch target sizes (minimum 44px)
- Readable text sizes across devices
- Sufficient color contrast ratios
- Focus management in modals

### Motion Accessibility
- Respect for `prefers-reduced-motion`
- Optional animation controls
- Non-essential motion can be disabled

## Performance Optimizations

### Code Splitting
- Route-based code splitting
- Component lazy loading
- Dynamic imports for heavy components

### Image Optimization
- Next.js Image component usage
- Responsive image sizes
- WebP format with fallbacks

### Caching Strategy
- TRPC query caching
- Static asset caching
- Service worker for offline support

### Bundle Optimization
- Tree shaking for unused code
- Webpack bundle analysis
- Critical CSS inlining