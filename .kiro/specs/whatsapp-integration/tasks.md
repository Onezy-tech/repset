# WhatsApp Integration Implementation Plan

## Overview

This implementation plan converts the WhatsApp integration design into a series of discrete, manageable coding tasks that build incrementally. Each task focuses on writing, modifying, or testing code and references specific requirements from the requirements document.

## Implementation Tasks

- [x] 1. Set up WhatsApp service foundation and phone number utilities






  - Create core WhatsApp service interfaces and phone number formatting utilities
  - Implement phone number validation and conversion logic for different formats (+91, 91, 10-digit)
  - Write unit tests for phone number formatting and validation functions
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9_


- [x] 2. Implement WhatsApp BaaS API client


  - Create WhatsApp API client class with authentication and client management methods
  - Implement connection status checking and message sending methods
  - Add error handling and response validation for all API calls
  - Write unit tests for API client methods and error scenarios
  - _Requirements: 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.6, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_

- [x] 3. Create WhatsApp service layer with credential management





  - Implement WhatsApp service class with database operations for credential storage
  - Create methods to generate, save, and retrieve admin WhatsApp credentials from AdminProfile
  - Add connection status checking that fetches credentials from database
  - Write unit tests for credential management and database operations
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 10.3, 10.4_

- [x] 4. Build WhatsApp tRPC router with admin procedures





  - Create WhatsApp tRPC router with credential setup and status checking procedures
  - Implement input validation schemas for all WhatsApp operations
  - Add admin permission middleware and error handling for all procedures
  - Write integration tests for tRPC router procedures
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 10.1, 10.2, 10.4_

- [x] 5. Implement message sending procedures in tRPC router
  - Add single message and bulk message sending procedures to WhatsApp router
  - Implement phone number formatting and member validation in message procedures
  - Create comprehensive error handling for message sending operations
  - Write unit tests for message sending procedures and error scenarios
  - **FIXED**: Corrected member-gym relationship queries to use `gymSubscriptions` instead of direct `gymId`
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7_

- [x] 6. Create WhatsApp header button component





  - Build WhatsApp status indicator component for admin header
  - Implement connection status polling and visual indicators (green/red)
  - Add click handler to open WhatsApp setup modal
  - Write component tests for status display and user interactions
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 10.5, 10.6_

- [x] 7. Build WhatsApp setup modal component





  - Create modal component for WhatsApp credential generation and connection
  - Implement multi-step flow: credentials → QR code → connection confirmation
  - Add QR code display and connection status polling functionality
  - Write component tests for setup flow and error handling
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 10.5, 10.6_

- [x] 8. Create single message modal component






  - Build message composition modal for individual member messaging
  - Implement message validation, sending, and success/error feedback
  - Add WhatsApp connection validation before allowing message sending
  - Write component tests for message composition and sending flow
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 10.5, 10.6_

- [x] 9. Build bulk message modal component





  - Create bulk message composition modal for multiple member messaging
  - Implement member selection display, message validation, and batch sending
  - Add progress tracking and detailed result display for bulk operations
  - Write component tests for bulk messaging flow and result handling
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 10.5, 10.6_

- [x] 10. Integrate WhatsApp components into members directory





  - Add WhatsApp message buttons to member cards and table rows
  - Implement bulk message selection and action buttons in members directory
  - Add WhatsApp connection status checks before showing message options
  - Write integration tests for member directory WhatsApp functionality
  - _Requirements: 4.1, 4.2, 5.1, 5.2, 4.7, 5.8, 10.1, 10.2, 10.5, 10.6, 10.7_

- [ ] 11. Add WhatsApp router to main tRPC router and admin layout
  - Integrate WhatsApp router into main tRPC router configuration
  - Add WhatsApp header button to admin layout component
  - Implement proper routing and navigation for WhatsApp features
  - Write end-to-end tests for complete WhatsApp integration flow
  - _Requirements: 1.1, 2.6, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 10.1, 10.2, 10.7_

- [x] 12. Create WhatsApp error handling and notification system


  - Implement WhatsApp-specific error types and error handling utilities
  - Create user-friendly error notifications for different failure scenarios
  - Add retry logic and graceful degradation for API failures
  - Write tests for error handling and notification display
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 10.6_

- [-] 13. Add WhatsApp TypeScript types and interfaces



  - Create comprehensive TypeScript interfaces for WhatsApp operations
  - Define types for credentials, connection status, and message results
  - Add type extensions for member profiles with WhatsApp capabilities
  - Write type validation tests and ensure type safety across components
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 10.1, 10.2, 10.4, 10.5_


- [ ] 14. Implement environment configuration and feature flags
  - Add environment variable validation for WhatsApp BaaS credentials
  - Create feature flags for WhatsApp functionality and configuration options
  - Implement graceful handling when required environment variables are missing
  - Write configuration validation tests and deployment checks

  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 10.1, 10.2_

- [ ] 15. Create comprehensive test suite and documentation
  - Write end-to-end tests for complete WhatsApp integration workflow
  - Add performance tests for bulk message operations and API calls
  - Create integration tests for database operations and external API calls
  - Document WhatsApp integration setup and usage for administrators
  - _Requirements: All requirements - comprehensive testing and validation_