# Implementation Plan

- [x] 1. Set up React Query configuration and custom hooks for data fetching

  - Configure React Query client with appropriate default settings for caching and error handling
  - Create custom hooks for staff data fetching (useGymStaff, useGymStaffStats)
  - Create custom hooks for member data fetching (useGymMembers, useGymMemberStats)
  - Create custom hooks for plans data fetching (useGymPlans)
  - Implement debounced search functionality for optimized API calls
  - _Requirements: 4.3, 6.1, 6.2, 6.3, 6.4_

- [x] 2. Create TypeScript interfaces and utility functions for API integration

  - Create TypeScript interfaces that match the actual API response structures from tRPC endpoints
  - Define filter and search interfaces (StaffFilters, MemberFilters) that match component state
  - Create utility functions for data transformation (date formatting, status mapping, price formatting)
  - Add debounced search hook for optimized API calls
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 3. Integrate GymStaff component with tRPC API endpoints

  - Replace mock data with api.gym.staff.getStaff.useQuery for fetching real staff data
  - Integrate api.gym.staff.getStaffStats.useQuery for displaying real statistics
  - Update component to handle the actual API response structure (staff array with user, role, etc.)
  - Implement proper loading states with skeleton loaders matching the existing design
  - Add error handling with user-friendly error messages and retry functionality
  - Connect search and filter functionality to API parameters
  - Maintain existing UI design and animations while using real data
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 4. Integrate GymMembers component with tRPC API endpoints

  - Replace mock data with api.gym.members.getMembers.useQuery for fetching real member data
  - Integrate api.gym.members.getMemberStats.useQuery for displaying real statistics
  - Update component to handle the actual API response structure (members array with user, subscription, plan, etc.)
  - Implement proper loading states with skeleton loaders matching the existing design
  - Add error handling with user-friendly error messages and retry functionality
  - Connect search and filter functionality to API parameters
  - Maintain existing UI design and animations while using real data
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 5. Integrate GymPlans component with tRPC API endpoints

  - Replace mock data with api.gym.plans.getAll.useQuery for fetching real plan data
  - Implement client-side sorting logic for plans data based on user selection
  - Update component to handle the actual API response structure (plans array with subscription counts, revenue, etc.)
  - Implement proper loading states with skeleton loaders matching the existing design
  - Add error handling with user-friendly error messages and retry functionality
  - Maintain existing UI design and animations while using real data
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 6. Create reusable skeleton loader components

  - Create StaffCardSkeleton component matching the staff card layout
  - Create MemberRowSkeleton component matching the member list layout
  - Create PlanCardSkeleton component matching the plan card layout
  - Create StatCardSkeleton component for statistics displays
  - Implement error boundary components for graceful error handling
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [x] 7. Implement comprehensive error handling and retry logic

  - Add retry logic with exponential backoff for failed API requests using React Query
  - Create contextual empty states for when no data matches filters
  - Implement proper error message display with actionable recovery options
  - Add error boundaries to catch and handle component-level errors
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [x] 8. Optimize performance and caching strategies

  - Configure React Query cache times and stale times for optimal performance
  - Implement automatic data refetching when components become visible
  - Add cache invalidation strategies for when data is modified
  - Optimize search functionality with proper debouncing (300ms delay)
  - Add proper cleanup for API requests when components unmount
  - _Requirements: 4.1, 4.2, 4.4, 4.5, 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 9. Integrate GymPayments component with tRPC API endpoints

  - Create custom hook useGymPayments for fetching payment data using api.gym.payments.getPayments.useQuery
  - Create custom hook useGymPaymentStats for fetching payment analytics using api.gym.payments.getAnalytics.useQuery
  - Replace mock payment data with real API calls and handle the actual response structure
  - Implement proper loading states with skeleton loaders matching the existing design
  - Add error handling with user-friendly error messages and retry functionality
  - Connect filter functionality (status, method, date range) to API parameters
  - Maintain existing UI design and animations while using real data
  - Add payment refund functionality using api.gym.payments.processRefund.useMutation

  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 10. Create payment-specific skeleton and empty state components


  - Create PaymentRowSkeleton component matching the payment list layout
  - Create PaymentsEmptyState component for when no payments match filters
  - Update GymPayments component to use the new skeleton and empty state components
  - Ensure consistent styling with other gym components
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [x] 11. Add cache invalidation and real-time updates for payments






  - Implement cache invalidation when payments are processed or refunded
  - Take confirmation for refund before refunding
  - Add optimistic updates for payment status changes
  - Configure appropriate cache times for payment data (shorter than other data due to frequent changes)
  - Add automatic refetching when payment-related actions are performed
  - _Requirements: 4.1, 4.2, 4.4, 4.5, 6.1, 6.2, 6.3, 6.4, 6.5_
