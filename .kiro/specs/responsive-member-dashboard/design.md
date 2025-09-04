# Design Document

## Overview

The responsive member dashboard will be rebuilt as a pixel-perfect implementation matching the provided design mockups, featuring a modern dark theme with glassmorphism effects. The design emphasizes modular client-side components that can be used directly in the dashboard page, comprehensive Framer Motion animations, and interactive data visualization using Recharts. The dashboard will replace old code with new modular components while maintaining TRPC integration for data fetching.

## Architecture

### Component Hierarchy

```
MemberDashboardPage ('use client')
├── MemberLayout (responsive wrapper with UnifiedSidebar)
│   ├── MemberHeader (with search, quick check-in, notifications, profile)
│   └── Dashboard Content Grid (grid-cols-1 xl:grid-cols-12)
│       ├── Primary Content Column (xl:col-span-8)
│       │   ├── SubscriptionCard (client component)
│       │   ├── TodayGlance (client component)
│       │   ├── ProgressSection (client component with modals)
│       │   │   ├── AddMeasurementModal
│       │   │   ├── AddWorkoutModal
│       │   │   ├── AddDietModal
│       │   │   └── WorkoutRoutineModal
│       │   ├── ClassesSchedule (client component)
│       │   └── PaymentsSection (client component)
│       └── Secondary Content Column (xl:col-span-4)
│           ├── QuickActions (client component with measurement modal)
│           ├── SupportSection (client component with modals)
│           ├── MemberStats (inline component)
│           └── Achievements (inline component)
```

### Responsive Breakpoints

- **Mobile**: `< 768px` - Single column layout (grid-cols-1), collapsed UnifiedSidebar, space-y-6
- **Tablet**: `768px - 1024px` - Responsive grid with sm:space-y-8, gap-6 sm:gap-8
- **Desktop**: `> 1024px` - 12-column grid (xl:grid-cols-12) with xl:col-span-8/4 split
- **Component Level**: Individual components use responsive classes (md:grid-cols-2, lg:grid-cols-3)

### Layout Strategy

- **CSS Grid**: Primary layout using Tailwind grid classes (grid-cols-1 xl:grid-cols-12)
- **Flexbox**: Component-level layouts with flex, items-center, justify-between
- **Spacing System**: Consistent spacing using space-y-6 sm:space-y-8, gap-6 sm:gap-8
- **Glassmorphism**: bg-gray-900/50 backdrop-blur-sm border border-gray-800 for card styling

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

interface SubscriptionCardProps {
  subscription: GymSubscription | null;
}

interface WorkoutRoutineItem {
  id: string;
  exerciseName: string;
  sets: number;
  reps: string;
  restSeconds: number;
  weight?: number;
  notes?: string;
  completed: boolean;
  targetMuscles: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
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
  createdBy: string;
  lastModified: string;
}

interface WorkoutRoutineModalProps {
  isOpen: boolean;
  onClose: () => void;
  routineId: string;
}

interface ClassItem {
  id: string;
  title: string;
  instructor: {
    name: string;
    avatar: string; // Generated using readdy.ai API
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
  category: 'Cardio' | 'Strength' | 'Flexibility';
}

interface TodayData {
  attendance: {
    lastCheckIn: string;
    nextCheckOut: string | null;
    weekStreak: number;
  };
  classes: ClassItem[];
  notifications: Array<{
    id: string;
    type: 'CLASS_REMINDER' | 'PAYMENT_SUCCESS' | 'ACHIEVEMENT';
    title: string;
    time: string;
    read: boolean;
  }>;
}

interface PaymentTransaction {
  id: string;
  amount: number;
  currency: string;
  status: 'CAPTURED' | 'PENDING' | 'AUTHORIZED' | 'FAILED' | 'REFUNDED';
  provider: string;
  providerId: string;
  date: string;
  planName: string;
  receiptUrl: string;
  description: string;
}

interface MeasurementData {
  date: string;
  weight: number;
  bodyFat: number;
}

interface DietPlan {
  id: string;
  name: string;
  category: 'MUSCLE_GAIN' | 'WEIGHT_LOSS' | 'MAINTENANCE';
  targetCalories: number;
  consumedCalories: number;
  mealsToday: number;
  totalMeals: number;
  meals: Array<{
    name: string;
    completed: boolean;
    calories: number;
  }>;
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

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface AddMeasurementModalProps extends ModalProps {}
interface AddWorkoutModalProps extends ModalProps {}
interface AddDietModalProps extends ModalProps {}
```

### Component Specifications

#### 1. MemberLayout
- **Purpose**: Responsive wrapper with UnifiedSidebar integration
- **Styling**: Uses existing MemberLayout component with proper responsive behavior
- **Header Integration**: MemberHeader with search, quick check-in, notifications, and profile dropdown
- **Sidebar**: UnifiedSidebar that collapses on mobile with hamburger menu

#### 2. SubscriptionCard
- **Purpose**: Display subscription status with glassmorphism styling
- **Styling**: bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800
- **Header Section**: Gradient background (from-red-600/20 to-red-800/20) with crown icon
- **Content Layout**: 3-column grid for dates, animated progress bar, 2-column feature grid
- **Actions**: Four action buttons (Renew, Details, History, Cancel) with proper spacing
- **Empty State**: Centered layout with crown icon and "View Plans" CTA for no subscription

#### 3. TodayGlance
- **Purpose**: Three-card overview of daily activities
- **Layout**: grid-cols-1 lg:grid-cols-3 with gradient background cards
- **Attendance Card**: Blue gradient with check-in time, week streak with fire icon, "Check Out" button
- **Classes Card**: Purple gradient with upcoming classes, instructor names, registration status
- **Notifications Card**: Green gradient with type-specific icons, unread count badge, "View All" button
- **Date Header**: Current date display (e.g., "Tuesday, Sep 2")

#### 4. ProgressSection
- **Purpose**: Tabbed interface with Recharts integration and comprehensive modals
- **Tab Navigation**: Three tabs (Measurements, Workouts, Diet Plans) with icons and active states
- **Measurements Tab**: LineChart for weight, AreaChart for body fat, 4-column quick stats grid
- **Workouts Tab**: Routine cards with status badges, progress bars, exercise tags, "View" and "Continue" buttons
- **Diet Tab**: Diet plan cards with category badges, calorie progress, meal completion checkboxes
- **Modals**: AddMeasurementModal, AddWorkoutModal, AddDietModal, WorkoutRoutineModal with comprehensive forms

#### 5. ClassesSchedule
- **Purpose**: Class booking with instructor avatars and capacity indicators
- **View Toggle**: List/Calendar toggle buttons with icons
- **Class Cards**: Instructor avatars (readdy.ai generated), difficulty/category badges, capacity progress bars
- **Registration Actions**: Register/Cancel/Join Waitlist buttons with appropriate states
- **Quick Stats**: 4-column grid showing Available Today, Registered, This Week, Total Attended
- **Calendar View**: Placeholder with "coming soon" message and fallback to list view

#### 6. PaymentsSection
- **Purpose**: Payment history with summary cards and filterable table
- **Summary Cards**: 3-card grid showing Total Paid, Pending, Total Transactions with gradient backgrounds
- **Status Filter**: Dropdown to filter by ALL, CAPTURED, PENDING, FAILED, REFUNDED
- **Payment Table**: Responsive table with Date, Description, Amount, Status, Actions columns
- **Status Badges**: Color-coded badges with icons (check, time, close, refund)
- **Quick Actions**: Make Payment, Payment Methods, Download All Receipts buttons

#### 7. QuickActions
- **Purpose**: Sidebar with gradient action buttons and integrated measurement modal
- **Action Buttons**: Gradient backgrounds with icons, titles, descriptions, and arrow indicators
- **Button Categories**: Record Measurement, View Routine, View Diet, Register for Class, Download Invoice, Update Profile, Contact Support
- **Today's Activity**: 2-column grid showing workout time and calories burned
- **Motivation Quote**: Daily quote with heart pulse icon in gradient card
- **Measurement Modal**: Dropdown for type selection, value input with units, informational text

#### 8. SupportSection
- **Purpose**: Comprehensive support with multiple contact methods and ticket management
- **Contact Options**: 3-card grid (Live Chat, Call Support, Email Us) with gradient backgrounds
- **Recent Tickets**: Ticket cards with status/priority badges, creation dates, message counts
- **FAQ Section**: Expandable question cards with arrow indicators
- **Create Ticket Modal**: Form with subject, priority dropdown, description textarea, character count
- **Live Chat Modal**: Chat interface with online status, message input, send button

## Data Models

### TRPC Integration Points

```typescript
// Subscription data for SubscriptionCard
const subscription = trpc.member.subscription.useQuery({ gymId });

// Today's activities for TodayGlance
const todayData = trpc.member.today.useQuery({ gymId });

// Progress tracking for ProgressSection
const measurements = trpc.member.measurements.useQuery({ gymId });
const workouts = trpc.member.workouts.useQuery({ gymId });
const dietPlans = trpc.member.diet.useQuery({ gymId });

// Classes and schedule for ClassesSchedule
const classes = trpc.member.classes.useQuery({ gymId });

// Payment history for PaymentsSection
const payments = trpc.member.payments.useQuery({ gymId });

// Support tickets for SupportSection
const tickets = trpc.member.support.useQuery({ gymId });

// Member stats and achievements (inline components)
const memberStats = trpc.member.stats.useQuery({ gymId });
const achievements = trpc.member.achievements.useQuery({ gymId });
```

### State Management

- **Local State**: useState for modals (showAddMeasurementModal, showWorkoutModal, etc.), active tabs, form data
- **Server State**: TRPC queries with React Query caching for all data fetching
- **Form State**: Local useState for form data in modals (AddMeasurementModal, AddWorkoutModal, AddDietModal)
- **Animation State**: Framer Motion variants (containerVariants, itemVariants) and AnimatePresence for modals

## Error Handling

### Error States
- Empty states for no subscription (SubscriptionCard with crown icon and "View Plans" CTA)
- No data states for empty lists (e.g., "No payments found" in PaymentsSection)
- Calendar view placeholder ("Interactive calendar coming soon")
- Failed payment retry buttons in PaymentsSection

### Loading States
- Motion.div animations with staggered loading (delay: index * 0.1)
- Skeleton loaders can be added for initial data loading
- Form submission states with disabled buttons during processing

### Validation
- Form validation in modals with required fields and proper input types
- Character count limits (e.g., 500 characters for descriptions)
- Real-time validation feedback with focus:ring-2 focus:ring-red-500 styling

## Testing Strategy

### Component Testing
- Test each client component (SubscriptionCard, TodayGlance, ProgressSection, etc.) with React Testing Library
- Test modal interactions (opening/closing, form submissions)
- Test responsive behavior across breakpoints
- Test animation states and Framer Motion interactions

### Integration Testing
- Test TRPC integration with mock data for each component
- Test component interactions (e.g., opening modals from ProgressSection)
- Test form submissions and data handling in modals

### Visual Testing
- Pixel-perfect comparison with provided design mockups
- Cross-browser testing for glassmorphism effects and backdrop-blur
- Mobile responsiveness testing for touch interactions

## Accessibility Considerations

### Keyboard Navigation
- All interactive elements (buttons, modals, forms) accessible via keyboard
- Proper tab order and focus management
- Modal focus trapping with proper close button handling

### Screen Reader Support
- Semantic HTML structure with proper headings (h2, h3, h4)
- ARIA labels for icons and interactive elements
- Status announcements for form submissions and state changes

### Visual Accessibility
- Sufficient color contrast with dark theme (white text on dark backgrounds)
- Color-coded elements also have text/icon indicators (status badges with icons)
- Touch target sizes appropriate for mobile interactions

## Performance Optimizations

### Component Optimization
- Client components ('use client') only where needed for interactivity
- Modular component design for better tree shaking
- Efficient re-renders with proper key props and memo usage

### Animation Performance
- Framer Motion optimizations with transform and opacity animations
- Staggered animations with reasonable delays (0.1s intervals)
- AnimatePresence for efficient modal mounting/unmounting

### Data Fetching
- TRPC query caching and background refetching
- Optimistic updates for user actions
- Efficient data structures matching component needs

### Bundle Size
- Recharts for charts (tree-shakeable)
- Framer Motion for animations (optimized bundle)
- Tailwind CSS for styling (purged unused classes)