# Support Service UI Fixes Implementation Plan

- [x] 1. Fix super admin message auto-refresh issue



  - Replace router.refresh() calls with proper state management in SuperAdminTicketClient component
  - Implement optimistic updates for message sending to show messages immediately
  - Add proper tRPC query invalidation to refresh data without full page reload
  - Test that super admin messages appear immediately without manual refresh
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 2. Implement proper message alignment system



  - Create MessageItem component with conditional left/right alignment based on sender
  - Update message rendering logic to check if message sender matches current user
  - Implement proper CSS classes for justify-start (left) and justify-end (right) alignment
  - Add visual distinction between super admin messages and user messages
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8_

- [x] 3. Fix file upload visibility and display


  - Update message content rendering to properly display file attachments
  - Create FileAttachmentDisplay component to show uploaded files with download links
  - Add file type icons and proper file size formatting
  - Implement file preview functionality for images
  - Test that super admins can see and download user-uploaded files
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 4. Stabilize chat UI layout and prevent shifting


  - Implement fixed-height chat container with proper overflow handling
  - Add stable scroll management that maintains position during updates
  - Fix CSS layout to prevent UI elements from shifting down after multiple messages
  - Implement proper flex layout for chat container with fixed header and input areas
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [x] 5. Enhance message input and sending functionality


  - Update message input component to support file attachments
  - Add file selection and preview functionality before sending
  - Implement proper loading states and error handling for message sending
  - Add message status indicators (sending, sent, failed)
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

- [x] 6. Improve real-time communication and performance


  - Implement proper tRPC subscription or polling for real-time message updates
  - Add optimistic updates for better perceived performance
  - Implement proper error handling and retry logic for failed operations
  - Add connection status indicators and offline support
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 7. Add comprehensive testing for chat functionality



  - Write unit tests for MessageItem component alignment logic
  - Create tests for file attachment display and download functionality
  - Add integration tests for message sending and real-time updates
  - Test chat layout stability with various message counts and types
  - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.1, 6.1, 7.1_

- [x] 8. Modularize and optimize existing support system components



  - Break down SuperAdminTicketClient into smaller, focused components (MessageList, MessageInput, TicketSidebar)
  - Extract message rendering logic into reusable MessageItem component
  - Create dedicated hooks for support functionality (useTicketMessages, useMessageSending, useFileUpload)
  - Optimize existing support components by removing duplicate code and improving reusability
  - Create shared utility functions for support system (formatTicketData, getStatusColor, getPriorityColor)
  - Reorganize support-related files into proper folder structure with clear separation of concerns



  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [ ] 9. Validate and test the complete fix
  - Test super admin message sending without manual refresh requirement
  - Verify proper left-right message alignment for all user types
  - Confirm file uploads are visible and downloadable by super admins
  - Validate chat UI remains stable with multiple messages and file attachments
  - Test real-time communication works consistently for all participants
  - _Requirements: 1.1, 1.2, 2.1, 2.2, 3.1, 3.2, 4.1, 4.2, 5.1, 5.2, 6.1, 6.2, 7.1, 7.2_
