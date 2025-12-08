# Implementation Plan

- [x] 1. Database schema setup and migrations
  - GymQRCode model already exists in Prisma schema with all required fields
  - QR-related fields already exist in Attendance model (qrCodeId, verificationToken)
  - QR-related fields already exist in StaffAttendance model (qrCodeId, verificationToken)
  - Indexes already configured for performance optimization
  - _Requirements: 2.2, 2.3, 6.1_

- [x] 2. Install qrcode npm package










  - Install qrcode package for QR code image generation
  - Install @types/qrcode for TypeScript support
  - _Requirements: 2.4_

- [x] 3. Implement QR code service layer





  - Create QRCodeService class in `src/server/services/qr/qrCodeService.ts`
  - Implement generateQRCode method with HMAC-SHA256 signature generation
  - Implement verifySignature method for QR code validation
  - Implement generateQRImages method using qrcode npm package (PNG and SVG formats)
  - Implement deactivateQRCode method
  - Implement getQRCodeStats method with date range filtering
  - Add error handling and logging
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 6.1, 6.2, 6.4_

- [x] 4. Implement unified attendance service layer





  - Create unified AttendanceService class in `src/server/services/qr/attendanceService.ts`
  - Implement processCheckIn method with role detection (member vs staff)
  - Implement checkDuplicateCheckIn method with different windows for members (4 hours) and staff (same day)
  - Implement getUserAttendance method with pagination and role-based filtering
  - Implement getAttendanceStats method supporting member/staff/all filters
  - Implement exportAttendance method for CSV and JSON formats
  - Implement processCheckOut method for both member and staff
  - Leverage existing staff attendance service for staff hours calculation
  - Add comprehensive error handling
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 5.1, 5.2, 5.3, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5_

- [x] 5. Create admin QR management tRPC router




  - Create adminQRAttendanceRouter in `src/server/api/routers/admin/qrAttendance.ts`
  - Implement generateQRCode mutation with permission checks
  - Implement listQRCodes query with usage statistics
  - Implement deactivateQRCode mutation
  - Implement getQRCodeStats query with date range support
  - Implement getAttendanceReport query with filters for member/staff
  - Implement exportAttendance mutation for CSV/JSON export
  - Add input validation using Zod schemas
  - Integrate with existing admin middleware for authorization
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 4.1, 4.2, 4.3, 4.4, 4.5, 6.3_

- [x] 6. Create unified check-in tRPC router




  - Create qrAttendanceRouter in `src/server/api/routers/qrAttendance.ts`
  - Implement checkIn mutation with signature verification and role detection
  - Add subscription validation for members and staff profile validation for staff
  - Implement duplicate check-in prevention with role-specific windows
  - Implement getMyAttendance query with role-aware filtering
  - Implement getMyStats query with role-specific metrics
  - Implement checkOut mutation supporting both member and staff
  - Add rate limiting middleware (5 attempts/min per user, 100/min per QR code)
  - Integrate with Clerk authentication
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 3.1, 3.2, 3.3, 3.4, 3.5, 5.1, 5.2, 5.3, 6.2, 6.3, 6.5_

- [x] 7. Register routers in root tRPC router




  - Import adminQRAttendanceRouter in admin router index
  - Import qrAttendanceRouter in root router
  - Add qrAttendance router to appRouter in `src/server/api/root.ts`
  - Export router types for client-side usage
  - _Requirements: All API requirements_

- [x] 8. Create QR code check-in page




  - Create page component at `src/app/qr/check-in/page.tsx`
  - Extract and validate QR code parameters from URL (code, signature, gymId)
  - Implement authentication check with redirect to sign-in if needed
  - Call checkIn tRPC mutation with QR parameters
  - Display role-specific success message (member vs staff)
  - Handle all error cases (invalid signature, inactive QR, duplicate check-in, no subscription)
  - Show duplicate check-in error with last check-in time and check-out option
  - Add loading states and animations
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 5.3, 6.3_

- [x] 9. Create admin QR code generator component





  - Create QRCodeGenerator component in `src/components/admin/qr/QRCodeGenerator.tsx`
  - Build form with name and description fields
  - Call generateQRCode tRPC mutation
  - Display generated QR code preview
  - Add download buttons for PNG and SVG formats
  - Implement print functionality
  - Add success/error notifications
  - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [x] 10. Create admin QR code list component





  - Create QRCodeList component in `src/components/admin/qr/QRCodeList.tsx`
  - Call listQRCodes tRPC query
  - Display table with QR codes, status, and usage statistics
  - Add status indicators (active/inactive badges)
  - Implement deactivate action with confirmation dialog
  - Add view details modal showing QR code and statistics
  - Include pagination if needed
  - _Requirements: 2.1, 2.5, 6.2_

- [x] 11. Create admin QR management page





  - Create page at `src/app/[gymId]/admin/qr-codes/page.tsx`
  - Integrate QRCodeGenerator and QRCodeList components
  - Add gym context and permission checks
  - Implement responsive layout
  - _Requirements: 2.1, 2.2, 2.5_

- [x] 12. Enhance admin attendance dashboard










  - Locate existing attendance dashboard component
  - Add tabs for member and staff attendance views
  - Implement real-time check-in feed showing both members and staff
  - Add staff attendance summary (present/absent/late counts)
  - Display top visiting members
  - Add peak hours visualization chart
  - Call getAttendanceReport tRPC query with filters
  - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [x] 13. Create admin attendance report component





  - Create AttendanceReport component in `src/components/admin/attendance/AttendanceReport.tsx`
  - Add date range selector
  - Implement filters (QR code, user type: member/staff/all)
  - Display detailed attendance table with pagination
  - For staff: Include working hours and overtime columns
  - Add export functionality (CSV/JSON) with user type selection
  - Call exportAttendance tRPC mutation
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [x] 14. Create user attendance history component





  - Create AttendanceHistory component in `src/components/attendance/AttendanceHistory.tsx`
  - Call getMyAttendance tRPC query
  - Display list of past check-ins with role-aware formatting
  - Add date range filters
  - Show gym location, check-in/check-out times
  - For staff: Display working hours and overtime
  - Implement pagination
  - _Requirements: 3.1, 3.2, 3.3_

- [x] 15. Create user attendance statistics component








  - Create AttendanceStats component in `src/components/attendance/AttendanceStats.tsx`
  - Call getMyStats tRPC query
  - Display visit count and current streak (members)
  - Show monthly trends chart
  - For members: Display goal progress
  - For staff: Show total hours worked and attendance rate
  - Add period selector (week/month/year)
  - _Requirements: 3.1, 3.5_

- [x] 16. Create user attendance pages





  - Create member attendance page at `src/app/[gymId]/member/me/attendance/page.tsx`
  - Create staff attendance page at `src/app/[gymId]/staff/attendance/page.tsx`
  - Integrate AttendanceHistory and AttendanceStats components
  - Add role-specific layouts and messaging
  - Implement responsive design
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 17. Add environment variables and configuration





  - Add QR_CODE_SECRET to environment variables
  - Add QR_CODE_DUPLICATE_WINDOW_HOURS configuration (default: 4)
  - Add QR_CODE_MAX_SCANS_PER_MINUTE configuration (default: 100)
  - Add ENABLE_QR_ATTENDANCE and ENABLE_QR_CHECKOUT feature flags
  - Update .env.example with new variables
  - _Requirements: 6.1, 6.4_
-

- [x] 18. Implement security audit logging




  - Add audit logging to QR code generation in service layer
  - Log all check-in attempts (success and failure) with user ID, QR code ID, timestamp, IP address
  - Log QR code deactivation events
  - Log failed signature verifications
  - Use existing SecurityAuditLog model
  - _Requirements: 6.5_

- [ ]* 19. Add comprehensive error handling and user feedback
  - Create error type enum for QR attendance errors
  - Implement user-friendly error messages for all error cases
  - Add retry mechanisms for transient failures
  - Create error boundary components for QR pages
  - Add toast notifications for success/error states
  - _Requirements: 1.5, 5.3, 6.3_

- [ ]* 20. Write unit tests for services
  - Test QRCodeService signature generation and verification
  - Test QRCodeService QR image generation
  - Test AttendanceService duplicate check-in detection for both roles
  - Test AttendanceService check-in validation logic
  - Test AttendanceService staff hours calculation
  - Test export formatting (CSV, JSON)
  - _Requirements: All_

- [ ]* 21. Write integration tests for tRPC routers
  - Test admin QR code generation flow
  - Test QR code deactivation and check-in failure
  - Test member check-in flow with valid QR code
  - Test staff check-in flow with hours calculation
  - Test duplicate check-in rejection for both roles
  - Test attendance report generation with filters
  - Test export functionality
  - _Requirements: All_
