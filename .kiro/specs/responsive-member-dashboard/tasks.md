# Implementation Plan

- [x] 1. Remove old dashboard code and prepare for new implementation

  - Remove existing dashboard page code that doesn't match the new design
  - Clean up any outdated components that will be replaced
  - Ensure MemberLayout and UnifiedSidebar are properly integrated
  - Verify TRPC routes are available for data fetching
  - _Requirements: 11.7_

-

- [x] 2. Create SubscriptionCard client component with glassmorphism styling


  - Create 'use client' component with SubscriptionCardProps interface
  - Implement glassmorphism styling (bg-gray-900/50 backdrop-blur-sm border border-gray-800)
  - Add gradient header section (from-red-600/20 to-red-800/20) with crown icon
  - Build 3-column date grid (Started, Current Period Ends, Next Billing)
  - Implement animated progress bar with motion.div and days remaining calculation
  - Add 2-column feature grid with checkmark icons
  - Create action buttons (Renew, Details, History, Cancel) with proper styling
  - Handle empty state with centered crown icon and "View Plans" CTA
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

- [x] 3. Build TodayGlance client component with three gradient cards









  - Create 'use client' component with grid-cols-1 lg:grid-cols-3 layout
  - Build Attendance card with blue gradient background and check-in time display
  - Add week streak display with fire icon and "Check Out" button with QR scan icon
  - Create Upcoming Classes card with purple gradient and class information
  - Display instructor names, times, registration status badges, and action buttons
  - Build Notifications card with green gradient and type-specific icons
  - Implement unread count badge and notification categorization
  - Add date header with current date formatting (e.g., "Tuesday, Sep 2")
  - Include motion.div animations with staggered delays (0.1, 0.2, 0.3)
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

- [x] 4. Create ProgressSection client component with tabbed interface and Recharts






  - Create 'use client' component with three tabs (Measurements, Workouts, Diet Plans)
  - Build tab navigation with icons (ruler, dumbbell, restaurant) and active states
  - Implement dynamic "Add" button that changes based on active tab
  - Create Measurements tab with LineChart for weight and AreaChart for body fat
  - Add 4-column quick stats grid (Current Weight, Weight Lost, Body Fat %, BMR)
  - Build Workouts tab with routine cards showing status badges and progress bars
  - Add exercise tags and "Continue"/"Start"/"View" buttons for each routine
  - Create Diet tab with diet plan cards showing category badges and calorie progress
  - Implement meal completion checkboxes and progress indicators
  - Add motion.div animations with key-based transitions between tabs
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

- [ ] 5. Build ClassesSchedule client component with instructor avatars and capacity indicators

  - Create 'use client' component with List/Calendar view toggle buttons
  - Implement class cards with instructor avatars using readdy.ai generated images
  - Add difficulty badges (Low/Medium/High) with appropriate color coding
  - Create category badges (Cardio/Strength/Flexibility) with distinct colors
  - Build capacity progress bars with gradient colors and percentage indicators
  - Add registration status badges ("Registered", "Available", "Full")
  - Implement action buttons (Register/Cancel/Join Waitlist/Details) with proper states
  - Create 4-column quick stats grid (Available Today, Registered, This Week, Total Attended)
  - Add calendar view placeholder with "coming soon" message and fallback to list
  - Include motion.div animations for class cards with index-based delays
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

- [ ] 6. Create PaymentsSection client component with summary cards and filterable table

  - Create 'use client' component with 3-card summary grid (Total Paid, Pending, Total Transactions)
  - Add gradient backgrounds and appropriate icons for each summary card
  - Implement status filter dropdown (ALL, CAPTURED, PENDING, FAILED, REFUNDED)
  - Build responsive payments table with Date, Description, Amount, Status, Actions columns
  - Create color-coded status badges with icons (check, time, close, refund)
  - Add action buttons for download receipt, view details, and retry failed payments
  - Implement quick actions buttons (Make Payment, Payment Methods, Download All Receipts)
  - Handle empty state with "No payments found" message and appropriate icon
  - Add motion.div animations for table rows with staggered delays
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

- [ ] 7. Build QuickActions client component with gradient action buttons

  - Create 'use client' component with action buttons featuring gradient backgrounds
  - Implement 7 action buttons (Record Measurement, View Routine, View Diet, Register for Class, Download Invoice, Update Profile, Contact Support)
  - Add icons, titles, descriptions, and arrow indicators for each button
  - Create integrated measurement recording modal with type dropdown and value input
  - Build Today's Activity section with 2-column grid (workout time, calories burned)
  - Add motivational quote section with heart pulse icon and gradient styling
  - Implement whileHover and whileTap animations for all buttons
  - Add measurement modal with proper form validation and unit display
  - Include AnimatePresence for modal entrance/exit animations
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_

- [ ] 8. Create SupportSection client component with comprehensive support features

  - Create 'use client' component with 3-card contact options grid
  - Build contact cards (Live Chat, Call Support, Email Us) with gradient backgrounds and hover effects
  - Implement recent tickets section with status and priority color-coded badges
  - Add ticket information (title, creation date, message count, last message)
  - Create FAQ section with expandable question cards and arrow indicators
  - Build Create Ticket modal with subject, priority dropdown, description textarea
  - Add character count (500 max) and form validation
  - Create Live Chat modal with chat interface, online status, and message input
  - Implement AnimatePresence for both modals with proper backdrop blur
  - Add motion.div animations for ticket cards with staggered loading
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

- [ ] 9. Create inline MemberStats and Achievements components for sidebar

  - Build MemberStats card with glassmorphism styling and member information
  - Display Member Since, Total Workouts, Classes Attended, Current Streak, Favorite Class
  - Highlight current streak in red color (text-red-400) for emphasis
  - Create Achievements card with recent accomplishments section
  - Implement achievement cards with gradient backgrounds (yellow, purple, green)
  - Add appropriate icons (trophy, medal, star) for different achievement types
  - Display achievement titles, descriptions, and completion dates
  - Use proper spacing and border styling for visual hierarchy
  - Add motion.div animations for both cards with appropriate delays
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [ ] 10. Build comprehensive modal components for data entry

  - Create AddMeasurementModal with date input, measurement type dropdown, and value input
  - Add measurement types (Weight, Body Fat %, Muscle Mass %) with appropriate units
  - Build AddWorkoutModal with comprehensive workout creation form
  - Include workout title, type dropdown, difficulty selection, duration input
  - Add weekly schedule selection, target muscle groups, and exercises management
  - Create AddDietModal with diet plan creation including nutrition targets
  - Add meal planning with quick templates and custom meal creation
  - Build WorkoutRoutineModal with detailed exercise tracking and progress display
  - Implement proper form validation, character limits, and submission handling
  - Add AnimatePresence animations and backdrop blur for all modals
  - _Requirements: 4.6, 8.2, 10.1, 10.7, 11.1, 11.2_

- [ ] 11. Implement comprehensive Framer Motion animations throughout dashboard

  - Create containerVariants and itemVariants for consistent staggered animations
  - Add whileHover (scale: 1.02-1.05) and whileTap (scale: 0.95-0.98) for all buttons
  - Implement AnimatePresence for all modals with initial/animate/exit props
  - Add motion.div animations for progress bars with duration and delay properties
  - Create staggered list animations with index-based delays (delay: index \* 0.1)
  - Implement hover:bg-opacity transitions and smooth state changes for cards
  - Add focus:ring-2 focus:ring-red-500 visual feedback for form inputs
  - Ensure all animations use appropriate easing and duration values
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8_

- [ ] 12. Integrate TRPC routes and implement proper error handling

  - Connect SubscriptionCard to trpc.member.subscription.useQuery
  - Integrate TodayGlance with trpc.member.today.useQuery for attendance and classes data
  - Connect ProgressSection to measurements, workouts, and diet TRPC queries
  - Integrate ClassesSchedule with trpc.member.classes.useQuery
  - Connect PaymentsSection to trpc.member.payments.useQuery
  - Integrate SupportSection with trpc.member.support.useQuery
  - Add proper error states and empty states for all components
  - Implement retry mechanisms for failed payments and other actions
  - _Requirements: 11.5, 11.2_

- [ ] 13. Build main MemberDashboardPage with proper component orchestration

  - Create 'use client' main dashboard page component
  - Implement MemberLayout wrapper with MemberHeader integration
  - Build responsive grid layout (grid-cols-1 xl:grid-cols-12) with proper spacing
  - Add primary content column (xl:col-span-8) with SubscriptionCard, TodayGlance, ProgressSection, ClassesSchedule, PaymentsSection
  - Create secondary content column (xl:col-span-4) with QuickActions, SupportSection, MemberStats, Achievements
  - Implement containerVariants and itemVariants for staggered component loading
  - Add proper space-y-6 sm:space-y-8 and gap-6 sm:gap-8 spacing
  - Ensure all components are properly imported and used as client components
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 11.1, 11.6_

- [ ] 14. Perform comprehensive testing and pixel-perfect validation
  - Test all components across mobile (< 768px), tablet (768px-1024px), and desktop (> 1024px) breakpoints
  - Verify glassmorphism effects (backdrop-blur-sm) work across different browsers
  - Test all modal interactions and form submissions
  - Validate Framer Motion animations and ensure smooth performance
  - Test Recharts responsiveness and data visualization accuracy
  - Verify all TRPC integrations and error handling
  - Ensure pixel-perfect match with provided design mockups
  - Test accessibility with keyboard navigation and screen readers
  - _Requirements: 1.1, 1.2, 1.3, 1.6, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7_
