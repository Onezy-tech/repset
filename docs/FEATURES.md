# Platform Features Documentation

This document provides a comprehensive overview of all features available in the gym management platform, organized by category with detailed explanations of capabilities, tier restrictions, and code implementation details.

## Table of Contents

- [Core Management Features](#core-management-features)
- [Operations & Fitness Features](#operations--fitness-features)
- [Analytics & Intelligence](#analytics--intelligence)
- [Communication & Mobile](#communication--mobile)
- [Advanced Features](#advanced-features)
- [Support & Migration](#support--migration)
- [Feature Tiers & Limitations](#feature-tiers--limitations)
- [Code Implementation Guide](#code-implementation-guide)

---

## Core Management Features

### 🧑‍🤝‍🧑 MEMBER_MANAGEMENT
**Complete member management system with profiles, measurements, and analytics**

#### Code Implementation:
- **Feature Guard**: `featureGuards.memberManagement()`
- **API Routes**: `gym.members.*`, `memberProfile.*`
- **Database Models**: `MemberProfile`, `Measurement`, `MeasurementType`
- **Services**: Member management services in `src/server/services/`

#### Capabilities:
- **`basic_profiles`** (Tier 1+): Create and manage basic member profiles with contact information, emergency contacts, and basic demographics
  - **Code**: `MemberProfile` model with basic fields (firstName, lastName, email, phone, etc.)
  - **API**: `memberProfile.create`, `memberProfile.update`, `memberProfile.getById`
  - **Components**: Member profile forms, member list views

- **`contact_management`** (Tier 1+): Manage member contact information, phone numbers, emails, and addresses
  - **Code**: Contact fields in `MemberProfile` (email, phone, address, emergencyContact)
  - **API**: Contact update endpoints within member profile routes
  - **Components**: Contact information forms and validation

- **`member_search`** (Tier 1+): Search and filter members by name, membership status, and basic criteria
  - **Code**: Search functionality in `gym.members.list` with filtering
  - **API**: Query parameters for name, status, and basic filters
  - **Components**: Search bars, filter dropdowns in member lists

- **`membership_tracking`** (Tier 1+): Track membership status, start/end dates, and subscription details
  - **Code**: `GymSubscription` model linked to `MemberProfile`
  - **API**: `gym.subscriptionManagement.*` routes
  - **Components**: Subscription status displays, renewal tracking

- **`custom_fields`** (Tier 2+): Add custom profile fields for specific gym needs (medical conditions, preferences, etc.)
  - **Code**: JSON fields in `MemberProfile` for extensible data
  - **API**: Custom field management in member profile endpoints
  - **Components**: Dynamic form builders, custom field editors

- **`document_upload`** (Tier 2+): Upload and manage member documents (waivers, medical certificates, photos)
  - **Code**: File upload integration with UploadThing
  - **API**: Document upload endpoints, file management routes
  - **Components**: File upload components, document viewers

- **`photo_support`** (Tier 2+): Member profile photos and image management
  - **Code**: `imageUrl` field in `MemberProfile`, UploadThing integration
  - **API**: Image upload and management endpoints
  - **Components**: Avatar upload, image cropping components

- **`bulk_import`** (Tier 2+): Import members in bulk via CSV or other formats
  - **Code**: CSV parsing and bulk insert operations
  - **API**: Bulk import endpoints with validation
  - **Components**: File upload for CSV, import progress tracking

- **`measurements`** (Tier 2+): Body measurements tracking (weight, body fat, muscle mass, etc.)
  - **Code**: `Measurement` and `MeasurementType` models
  - **API**: `memberProfile.measurements.*` routes
  - **Components**: Measurement input forms, progress charts

- **`member_transfer`** (Tier 3+): Transfer members between gym locations
  - **Code**: Multi-gym relationship management in member services
  - **API**: Member transfer endpoints across gym locations
  - **Components**: Location transfer forms, transfer history

- **`advanced_analytics`** (Tier 3+): Advanced member analytics, retention insights, and behavior patterns
  - **Code**: Analytics services with complex queries and data aggregation
  - **API**: `gym.adminDashboard.memberAnalytics` routes
  - **Components**: Analytics dashboards, retention charts

- **`member_analytics`** (Tier 3+): Detailed member performance analytics and progress tracking
  - **Code**: Performance calculation services, progress tracking algorithms
  - **API**: Member-specific analytics endpoints
  - **Components**: Individual member progress dashboards

#### Tier Limitations:
- **Tier 1**: Max 100 members, basic features only
- **Tier 2**: Max 1,000 members, includes measurements and custom fields
- **Tier 3**: Max 5,000 members, full analytics and transfer capabilities

---

### 👥 STAFF_MANAGEMENT
**Comprehensive staff management with roles, attendance, and payroll**

#### Code Implementation:
- **Feature Guard**: `featureGuards.staffManagement()`
- **API Routes**: `gym.staff.*`, `gym.enhancedStaff.*`, `gym.payroll.*`
- **Database Models**: `StaffProfile`, `StaffRoleDefinition`, `StaffAttendance`, `StaffPayroll`
- **Services**: Staff management services in `src/server/services/staff/`

#### Capabilities:
- **`staff_profiles`** (Tier 2+): Create and manage staff profiles with employment details, roles, and contact information
  - **Code**: `StaffProfile` model with employment details, `StaffInvite` for onboarding
  - **API**: `gym.staff.create`, `gym.staff.update`, `gym.staffInvites.*`
  - **Components**: Staff profile forms, staff directory, invite management

- **`role_management`** (Tier 2+): Define custom staff roles (Personal Trainer, Front Desk, Manager, etc.) with specific permissions
  - **Code**: `StaffRoleDefinition`, `StaffRoleAssignment` models
  - **API**: `gym.roles.*` routes for role CRUD operations
  - **Components**: Role definition forms, permission management UI

- **`basic_scheduling`** (Tier 2+): Basic staff scheduling and shift management
  - **Code**: Scheduling logic in staff services, shift management
  - **API**: Staff scheduling endpoints in `gym.staff.*`
  - **Components**: Schedule calendar, shift assignment forms

- **`staff_attendance`** (Tier 2+): Track staff check-in/check-out times, working hours, and attendance patterns
  - **Code**: `StaffAttendance` model with check-in/out tracking
  - **API**: `gym.staffAttendance.*`, `gym.simplifiedAttendance.*`
  - **Components**: Attendance tracking UI, time clock interface

- **`leave_management`** (Tier 2+): Manage staff leave requests, approvals, and leave balances
  - **Code**: `StaffLeaveRequest` model with approval workflow
  - **API**: Leave request endpoints in staff management routes
  - **Components**: Leave request forms, approval dashboards

- **`payroll_management`** (Tier 3+): Complete payroll system with salary calculations, deductions, and payment tracking
  - **Code**: `StaffPayroll`, `StaffPaymentRecord` models with calculation logic
  - **API**: `gym.payroll.*`, `gym.paymentTracking.*`
  - **Components**: Payroll calculation UI, payment tracking dashboards

- **`advanced_scheduling`** (Tier 3+): Advanced scheduling with conflict detection, automatic assignments, and optimization
  - **Code**: Advanced scheduling algorithms, conflict detection services
  - **API**: Enhanced scheduling endpoints with optimization
  - **Components**: Advanced scheduler with drag-drop, conflict warnings

- **`performance_analytics`** (Tier 3+): Staff performance metrics, productivity analysis, and KPI tracking
  - **Code**: Performance calculation services, KPI aggregation
  - **API**: Staff analytics endpoints in admin dashboard routes
  - **Components**: Performance dashboards, KPI charts

- **`staff_analytics`** (Tier 3+): Detailed staff analytics including attendance patterns, performance trends, and cost analysis
  - **Code**: Complex analytics queries, trend analysis algorithms
  - **API**: Detailed staff analytics in `gym.adminDashboard.*`
  - **Components**: Staff analytics dashboards, trend visualizations

#### Tier Limitations:
- **Tier 2**: Max 25 staff members, basic scheduling and attendance
- **Tier 3**: Max 100 staff members, full payroll and advanced analytics

---

### ✅ ATTENDANCE_TRACKING
**Member and staff attendance tracking with analytics**

#### Code Implementation:
- **Feature Guard**: `featureGuards.attendanceTracking()`
- **API Routes**: `gym.attendanceStats.*`, `gym.staffAttendance.*`
- **Database Models**: `Attendance`, `StaffAttendance`
- **Services**: Attendance tracking services, analytics calculations

#### Capabilities:
- **`manual_checkin`** (Tier 1+): Manual check-in/check-out for members and staff via admin interface
  - **Code**: `Attendance` model with manual entry functionality
  - **API**: `gym.attendanceStats.recordAttendance` endpoints
  - **Components**: Manual check-in forms, attendance entry interfaces

- **`basic_reports`** (Tier 1+): Basic attendance reports showing daily/weekly/monthly statistics
  - **Code**: Basic aggregation queries in attendance services
  - **API**: `gym.attendanceStats.getBasicReports`
  - **Components**: Simple attendance reports, basic charts

- **`attendance_history`** (Tier 1+): Historical attendance data and member visit patterns
  - **Code**: Historical data queries, visit pattern calculations
  - **API**: `gym.attendanceStats.getHistory`
  - **Components**: Attendance history tables, member visit logs

- **`qr_code_support`** (Tier 2+): QR code-based check-in system for contactless entry
  - **Code**: QR code generation and validation services
  - **API**: QR code check-in endpoints, code validation
  - **Components**: QR code generators, scanner interfaces

- **`mobile_checkin`** (Tier 2+): Mobile app check-in functionality for members
  - **Code**: Mobile-optimized check-in services
  - **API**: Mobile-specific attendance endpoints
  - **Components**: Mobile check-in UI, location-based check-in

- **`attendance_analytics`** (Tier 2+): Attendance analytics including peak hours, member frequency, and trends
  - **Code**: Analytics calculation services, trend analysis
  - **API**: `gym.attendanceStats.getAnalytics`
  - **Components**: Attendance analytics dashboards, trend charts

- **`staff_attendance`** (Tier 2+): Dedicated staff attendance tracking with working hours calculation
  - **Code**: `StaffAttendance` model with hours calculation
  - **API**: `gym.staffAttendance.*` routes
  - **Components**: Staff time clock, hours tracking UI

- **`automated_tracking`** (Tier 3+): Automated attendance tracking using RFID, biometric, or other systems
  - **Code**: Integration services for external tracking systems
  - **API**: Automated tracking webhook endpoints
  - **Components**: Integration configuration UI

- **`multi_location_tracking`** (Tier 3+): Track attendance across multiple gym locations
  - **Code**: Multi-location attendance aggregation services
  - **API**: Cross-location attendance endpoints
  - **Components**: Multi-location attendance dashboards

- **`pattern_analysis`** (Tier 3+): AI-powered analysis of attendance patterns and member behavior prediction
  - **Code**: ML algorithms for pattern recognition, prediction models
  - **API**: Advanced analytics endpoints with AI insights
  - **Components**: Pattern analysis dashboards, prediction charts

#### Tier Limitations:
- **Tier 1**: Manual check-in only, basic reporting
- **Tier 2**: QR codes, mobile check-in, staff attendance
- **Tier 3**: Full automation, multi-location, AI analytics

---

### 💳 PAYMENT_PROCESSING
**Complete payment processing with invoicing and financial tracking**

#### Code Implementation:
- **Feature Guard**: `featureGuards.paymentProcessing()`
- **API Routes**: `gym.payments.*`, `platform.enhancedPayment.*`, `platform.invoice.*`
- **Database Models**: `Payment`, `Invoice`, `PaymentMethod`, `GymSubscription`
- **Services**: Payment processing services, Razorpay integration

#### Capabilities:
- **`manual_payment_entry`** (Tier 1+): Manual payment recording for cash, check, and other offline payments
  - **Code**: `Payment` model with manual entry fields, cash payment tracking
  - **API**: `gym.payments.recordManualPayment`
  - **Components**: Manual payment entry forms, cash payment tracking

- **`basic_receipts`** (Tier 1+): Generate basic payment receipts and transaction records
  - **Code**: Receipt generation services, PDF creation
  - **API**: `gym.payments.generateReceipt`
  - **Components**: Receipt templates, print functionality

- **`payment_history`** (Tier 1+): Complete payment history and transaction logs
  - **Code**: Payment history queries, transaction logging
  - **API**: `gym.payments.getHistory`, `platform.paymentHistory.*`
  - **Components**: Payment history tables, transaction logs

- **`payment_tracking`** (Tier 1+): Track payment status, due dates, and overdue accounts
  - **Code**: Payment status tracking, due date calculations
  - **API**: `gym.payments.getOverdue`, payment status endpoints
  - **Components**: Payment status dashboards, overdue alerts

- **`recurring_payments`** (Tier 2+): Automated recurring payment processing for memberships
  - **Code**: `GymSubscription` with recurring billing logic
  - **API**: `gym.subscriptionManagement.*` with auto-billing
  - **Components**: Subscription management UI, billing cycle configuration

- **`online_gateway`** (Tier 2+): Online payment gateway integration (Stripe, Razorpay, etc.)
  - **Code**: Razorpay integration services, payment gateway APIs
  - **API**: `platform.enhancedPayment.*` routes
  - **Components**: Payment gateway UI, card payment forms

- **`payment_reminders`** (Tier 2+): Automated payment reminder notifications
  - **Code**: Reminder scheduling services, notification triggers
  - **API**: Payment reminder endpoints, notification services
  - **Components**: Reminder configuration UI, notification templates

- **`invoicing`** (Tier 2+): Professional invoice generation and management
  - **Code**: `Invoice` model with professional formatting
  - **API**: `platform.invoice.*` routes
  - **Components**: Invoice creation forms, invoice templates

- **`automated_processing`** (Tier 3+): Fully automated payment processing and reconciliation
  - **Code**: Automated payment processing workflows, reconciliation services
  - **API**: Automated processing endpoints, webhook handlers
  - **Components**: Automation configuration UI, processing status dashboards

- **`multi_location_payments`** (Tier 3+): Centralized payment processing across multiple locations
  - **Code**: Multi-location payment aggregation, centralized processing
  - **API**: Cross-location payment endpoints
  - **Components**: Multi-location payment dashboards

- **`financial_analytics`** (Tier 3+): Advanced financial analytics, revenue forecasting, and profitability analysis
  - **Code**: Financial analytics services, forecasting algorithms
  - **API**: `gym.financialAnalytics.*` routes
  - **Components**: Financial dashboards, revenue forecasting charts

- **`payment_analytics`** (Tier 3+): Payment behavior analysis, churn prediction, and revenue optimization
  - **Code**: Payment behavior analysis, ML-based churn prediction
  - **API**: Advanced payment analytics endpoints
  - **Components**: Payment behavior dashboards, churn analysis charts

#### Tier Limitations:
- **Tier 1**: Manual payments only, basic tracking
- **Tier 2**: Online payments, recurring billing, invoicing
- **Tier 3**: Full automation, multi-location, advanced analytics

---

## Operations & Fitness Features

### 🏃‍♀️ CLASS_MANAGEMENT
**Gym class scheduling, enrollment, and management system**

#### Code Implementation:
- **Feature Guard**: `featureGuards.custom('CLASS_MANAGEMENT')`
- **API Routes**: `gym.classes.*` (to be implemented)
- **Database Models**: `GymClass`, `ClassEnrollment`, `ClassCategory`
- **Services**: Class management services in `src/server/services/classes/`

#### Capabilities:
- **`class_scheduling`** (Tier 2+): Schedule gym classes with instructors, times, and capacity limits
  - **Code**: `GymClass` model with scheduling fields (startTime, endTime, capacity)
  - **API**: Class CRUD operations, scheduling endpoints
  - **Components**: Class scheduler, calendar views

- **`enrollment_management`** (Tier 2+): Manage class enrollments, cancellations, and capacity tracking
  - **Code**: `ClassEnrollment` model with enrollment status tracking
  - **API**: Enrollment endpoints, capacity checking
  - **Components**: Enrollment forms, class roster management

- **`instructor_assignment`** (Tier 2+): Assign instructors to classes and manage instructor schedules
  - **Code**: Instructor relationship in `GymClass`, staff assignment logic
  - **API**: Instructor assignment endpoints
  - **Components**: Instructor selection, schedule conflict checking

- **`class_categories`** (Tier 2+): Organize classes into categories (Yoga, Cardio, Strength, etc.)
  - **Code**: `ClassCategory` model with hierarchical organization
  - **API**: Category management endpoints
  - **Components**: Category management UI, class filtering

- **`waitlist_management`** (Tier 3+): Manage class waitlists and automatic enrollment from waitlists
  - **Code**: Waitlist functionality in `ClassEnrollment`, auto-enrollment logic
  - **API**: Waitlist management endpoints
  - **Components**: Waitlist UI, automatic enrollment notifications

- **`recurring_classes`** (Tier 3+): Set up recurring class schedules and series
  - **Code**: Recurring schedule logic, series management
  - **API**: Recurring class creation endpoints
  - **Components**: Recurring schedule builder, series management

- **`class_analytics`** (Tier 3+): Class attendance analytics, popularity metrics, and optimization insights
  - **Code**: Class analytics calculations, popularity algorithms
  - **API**: Class analytics endpoints
  - **Components**: Class performance dashboards, optimization insights

- **`automated_reminders`** (Tier 3+): Automated class reminders and notifications to enrolled members
  - **Code**: Reminder scheduling, notification triggers
  - **API**: Reminder configuration endpoints
  - **Components**: Reminder settings, notification templates

#### Tier Limitations:
- **Tier 2**: Max 50 classes, basic scheduling and enrollment
- **Tier 3**: Unlimited classes, waitlists, analytics, automation

---

### 💪 WORKOUT_MANAGEMENT
**Workout routines, exercise library, and fitness tracking**

#### Code Implementation:
- **Feature Guard**: `featureGuards.custom('WORKOUT_MANAGEMENT')`
- **API Routes**: `workout.*`
- **Database Models**: `WorkoutRoutine`, `WorkoutRoutineItem`, `Exercise`
- **Services**: Workout services, external exercise API integration

#### Capabilities:
- **`exercise_library`** (Tier 2+): Access to comprehensive exercise database with instructions and media
  - **Code**: `Exercise` model, external API integration for exercise data
  - **API**: `workout.searchExercises`, exercise database endpoints
  - **Components**: Exercise browser, search functionality, exercise details

- **`basic_routines`** (Tier 2+): Pre-built workout routines for different fitness goals
  - **Code**: `WorkoutRoutine` with predefined routines, template system
  - **API**: `workout.getTemplates`, routine management endpoints
  - **Components**: Routine templates, goal-based routine selection

- **`workout_tracking`** (Tier 2+): Track member workouts, sets, reps, and progress
  - **Code**: `WorkoutRoutineItem` with tracking fields, progress calculations
  - **API**: `workout.trackProgress`, workout logging endpoints
  - **Components**: Workout logging forms, progress tracking UI

- **`custom_routines`** (Tier 3+): Create custom workout routines tailored to individual members
  - **Code**: Custom routine builder, member-specific routine creation
  - **API**: `workout.createCustomRoutine`, routine customization endpoints
  - **Components**: Routine builder, drag-drop exercise assignment

- **`workout_analytics`** (Tier 3+): Workout performance analytics and progress visualization
  - **Code**: Workout analytics calculations, performance metrics
  - **API**: `workout.getAnalytics`, performance tracking endpoints
  - **Components**: Workout analytics dashboards, performance charts

- **`progress_tracking`** (Tier 3+): Detailed progress tracking with charts and milestone achievements
  - **Code**: Progress calculation algorithms, milestone tracking
  - **API**: `workout.getProgress`, milestone endpoints
  - **Components**: Progress charts, milestone celebrations, achievement tracking

- **`ai_recommendations`** (Tier 3+): AI-powered workout recommendations based on member goals and progress
  - **Code**: ML recommendation algorithms, goal-based suggestions
  - **API**: `workout.getRecommendations`, AI-powered endpoints
  - **Components**: Recommendation engine UI, personalized suggestions

#### Tier Limitations:
- **Tier 2**: Basic exercise library and pre-built routines
- **Tier 3**: Custom routines, analytics, AI recommendations

---

## Analytics & Intelligence

### 📊 ANALYTICS
**Business intelligence, reporting, and data analytics**

#### Capabilities:
- **`basic_reports`** (Tier 1+): Basic reports on membership, revenue, and attendance
- **`member_stats`** (Tier 1+): Member statistics and demographic breakdowns
- **`revenue_overview`** (Tier 1+): Basic revenue reporting and financial summaries
- **`advanced_analytics`** (Tier 2+): Advanced business analytics with trends and insights
- **`custom_dashboards`** (Tier 2+): Customizable dashboards with key performance indicators
- **`financial_reports`** (Tier 2+): Detailed financial reports including P&L, cash flow, and budget analysis
- **`data_export`** (Tier 3+): Export data in various formats (CSV, Excel, PDF) for external analysis
- **`predictive_insights`** (Tier 3+): AI-powered predictive analytics for member retention and revenue forecasting
- **`api_access`** (Tier 3+): API access for custom analytics and third-party integrations
- **`real_time_analytics`** (Tier 3+): Real-time data updates and live analytics dashboards

#### Tier Limitations:
- **Tier 1**: Basic reports only
- **Tier 2**: Advanced analytics, custom dashboards, financial reports
- **Tier 3**: Full analytics suite with AI, exports, and real-time data

---

## Communication & Mobile

### 📧 COMMUNICATION
**Email, SMS, WhatsApp, and push notification system**

#### Capabilities:
- **`email_notifications`** (Tier 1+): Basic email notifications for important events and updates
- **`basic_templates`** (Tier 1+): Pre-built email templates for common communications
- **`sms_notifications`** (Tier 2+): SMS notifications for urgent communications and reminders
- **`automated_campaigns`** (Tier 2+): Automated email campaigns for marketing and member engagement
- **`custom_templates`** (Tier 2+): Create custom email and SMS templates with branding
- **`whatsapp_integration`** (Tier 3+): WhatsApp messaging integration for direct member communication
- **`multi_channel`** (Tier 3+): Multi-channel communication campaigns across email, SMS, and WhatsApp
- **`advanced_automation`** (Tier 3+): Advanced automated communication workflows with triggers and conditions

#### Tier Limitations:
- **Tier 1**: Email notifications only with basic templates
- **Tier 2**: SMS, automated campaigns, custom templates
- **Tier 3**: WhatsApp, multi-channel, advanced automation

---

### 📱 MOBILE_APP
**Mobile application for members and staff**

#### Capabilities:
- **`member_app`** (Tier 2+): Mobile app for gym members with basic functionality
- **`basic_features`** (Tier 2+): Basic app features including check-in, class booking, and profile management
- **`push_notifications`** (Tier 2+): Push notifications for important updates and reminders
- **`staff_app`** (Tier 3+): Dedicated mobile app for gym staff with management features
- **`custom_branding`** (Tier 3+): Custom branded mobile app with gym logo and colors
- **`advanced_features`** (Tier 3+): Advanced app features including workout tracking, social features, and gamification
- **`offline_mode`** (Tier 3+): Offline functionality for areas with poor connectivity

#### Tier Limitations:
- **Tier 2**: Basic member app with core features
- **Tier 3**: Staff app, custom branding, advanced features

---

## Advanced Features

### 🏢 MULTI_LOCATION
**Manage multiple gym locations from a single dashboard**

#### Capabilities:
- **`location_management`** (Tier 2+): Manage multiple gym locations with centralized administration
- **`centralized_dashboard`** (Tier 2+): Single dashboard view of all locations with key metrics
- **`location_switching`** (Tier 2+): Easy switching between locations for management tasks
- **`cross_location_analytics`** (Tier 3+): Analytics and reporting across all locations
- **`member_transfers`** (Tier 3+): Transfer members between different gym locations
- **`unified_reporting`** (Tier 3+): Unified reporting and analytics across all locations

#### Tier Limitations:
- **Tier 2**: Max 3 locations, basic management
- **Tier 3**: Max 5 locations, full analytics and member transfers

---

### 🔌 API_ACCESS
**REST API access and third-party integrations**

#### Capabilities:
- **`rest_api`** (Tier 3+): Full REST API access for custom integrations and applications
- **`webhooks`** (Tier 3+): Webhook notifications for real-time event updates
- **`third_party_integrations`** (Tier 3+): Pre-built integrations with popular fitness and business tools
- **`custom_integrations`** (Tier 3+): Support for custom integration development

#### Tier Limitations:
- **Tier 3**: 10,000 API calls per month, full access to all endpoints

---

### 🎨 CUSTOM_BRANDING
**White-label branding and customization options**

#### Capabilities:
- **`logo_customization`** (Tier 3+): Upload custom gym logo and branding elements
- **`color_themes`** (Tier 3+): Customize color schemes and themes throughout the platform
- **`custom_domain`** (Tier 3+): Use custom domain for gym's platform access
- **`white_label`** (Tier 3+): Complete white-label solution with gym's branding

#### Tier Limitations:
- **Tier 3**: Full branding customization available

---

## Support & Migration

### 🛟 SUPPORT_SYSTEM
**Customer support ticketing and help desk system**

#### Capabilities:
- **`basic_support`** (Tier 1+): Basic email support with standard response times
- **`email_support`** (Tier 1+): Email-based support ticket system
- **`priority_support`** (Tier 2+): Priority support with faster response times
- **`live_chat`** (Tier 2+): Live chat support during business hours
- **`phone_support`** (Tier 3+): Phone support with dedicated support line
- **`dedicated_manager`** (Tier 3+): Dedicated customer success manager
- **`custom_training`** (Tier 3+): Custom training sessions and onboarding support

#### Tier Limitations:
- **Tier 1**: Email support only
- **Tier 2**: Priority support, live chat
- **Tier 3**: Phone support, dedicated manager, custom training

---

### 🔄 MIGRATION_TOOLS
**Tools for migrating data from other gym management systems**

#### Capabilities:
- **`basic_import`** (Tier 2+): Basic data import functionality for members and payments
- **`csv_import`** (Tier 2+): CSV file import with data validation
- **`data_validation`** (Tier 2+): Automatic data validation and error reporting during import
- **`automated_migration`** (Tier 3+): Automated migration from popular gym management systems
- **`custom_mapping`** (Tier 3+): Custom field mapping for complex data migrations
- **`migration_support`** (Tier 3+): Professional migration assistance and support

#### Tier Limitations:
- **Tier 2**: Basic import tools
- **Tier 3**: Full automated migration with professional support

---

## Feature Tiers & Limitations

### 🚀 Tier 1 (Launch Plan)
**Perfect for small gyms getting started**
- Max 100 members
- Core features with basic capabilities
- Email support
- 6 feature categories enabled

### 📈 Tier 2 (Scale Plan)  
**Ideal for growing gyms with multiple locations**
- Max 1,000 members
- Max 25 staff members
- Max 3 gym locations
- Advanced features enabled
- Priority support
- 12 feature categories enabled

### 👑 Tier 3 (Dominate Plan)
**For established gym chains ready to dominate their market**
- Max 5,000 members
- Max 100 staff members  
- Max 5 gym locations
- All features with full capabilities
- Dedicated support manager
- 14 feature categories enabled

---

## Feature Dependencies

Many features have dependencies on other features. For example:
- `custom_fields` depends on `basic_profiles`
- `payroll_management` depends on `staff_profiles` and `staff_attendance`
- `ai_recommendations` depends on `workout_tracking`
- `member_transfers` depends on `basic_profiles`

These dependencies ensure that advanced features have the necessary foundation to function properly.

---

## Integration Requirements

Some features require external integrations:
- **WORKOUT_MANAGEMENT**: Exercise database API
- **COMMUNICATION**: Email/SMS service providers
- **MOBILE_APP**: Mobile app development and deployment
- **API_ACCESS**: API infrastructure and documentation

---

## Code Implementation Guide

### 🛡️ Feature Guards Usage

```typescript
// Protect routes with feature guards
export const createMemberRouter = router({
  create: protectedProcedure
    .use(featureGuards.memberManagement({ capability: 'basic_profiles' }))
    .input(createMemberSchema)
    .mutation(async ({ ctx, input }) => {
      // Implementation
    }),
    
  addMeasurement: protectedProcedure
    .use(featureGuards.memberManagement({ capability: 'measurements' }))
    .input(measurementSchema)
    .mutation(async ({ ctx, input }) => {
      // Implementation
    })
});
```

### 🔍 Feature Access Checking

```typescript
// Check feature access in components
const { hasAccess, availableCapabilities } = await checkFeatureAccess(
  ctx,
  'MEMBER_MANAGEMENT',
  PermissionLevel.FULL,
  'measurements'
);

if (!hasAccess) {
  throw new TRPCError({
    code: "FORBIDDEN",
    message: "Measurements feature not available in your plan"
  });
}
```

### 📊 Database Models Mapping

| Feature Code | Primary Models | Related Models |
|--------------|----------------|----------------|
| `MEMBER_MANAGEMENT` | `MemberProfile` | `Measurement`, `MeasurementType`, `GymSubscription` |
| `STAFF_MANAGEMENT` | `StaffProfile` | `StaffAttendance`, `StaffPayroll`, `StaffRoleDefinition` |
| `ATTENDANCE_TRACKING` | `Attendance` | `StaffAttendance` |
| `PAYMENT_PROCESSING` | `Payment` | `Invoice`, `PaymentMethod`, `GymSubscription` |
| `CLASS_MANAGEMENT` | `GymClass` | `ClassEnrollment`, `ClassCategory` |
| `WORKOUT_MANAGEMENT` | `WorkoutRoutine` | `WorkoutRoutineItem`, `Exercise` |
| `ANALYTICS` | N/A (Computed) | All models for analytics |
| `COMMUNICATION` | `Notification` | Email/SMS service integrations |

### 🚀 API Route Structure

```
/api/trpc/
├── gym/
│   ├── members.*           # MEMBER_MANAGEMENT
│   ├── staff.*             # STAFF_MANAGEMENT  
│   ├── attendanceStats.*   # ATTENDANCE_TRACKING
│   ├── payments.*          # PAYMENT_PROCESSING
│   ├── classes.*           # CLASS_MANAGEMENT
│   └── adminDashboard.*    # ANALYTICS
├── platform/
│   ├── subscription.*     # Platform subscriptions
│   ├── invoice.*          # PAYMENT_PROCESSING (invoicing)
│   └── enhancedPayment.*  # PAYMENT_PROCESSING (gateways)
├── memberProfile.*        # MEMBER_MANAGEMENT (profiles)
├── workout.*              # WORKOUT_MANAGEMENT
├── simpleSupport.*        # SUPPORT_SYSTEM
└── admin/
    ├── whatsapp.*         # COMMUNICATION (WhatsApp)
    └── monitoring.*       # System monitoring
```

### 🔧 Service Layer Organization

```
src/server/services/
├── gym/                   # Core gym operations
├── member/               # MEMBER_MANAGEMENT services
├── staff/                # STAFF_MANAGEMENT services
├── payment/              # PAYMENT_PROCESSING services
├── attendance/           # ATTENDANCE_TRACKING services
├── analytics/            # ANALYTICS services
├── communication/        # COMMUNICATION services
├── features/             # Feature access control
└── platform/             # Platform-level services
```

### 🎨 Component Structure

```
src/components/
├── gym/
│   ├── members/          # MEMBER_MANAGEMENT UI
│   ├── staff/            # STAFF_MANAGEMENT UI
│   ├── attendance/       # ATTENDANCE_TRACKING UI
│   ├── payments/         # PAYMENT_PROCESSING UI
│   ├── classes/          # CLASS_MANAGEMENT UI
│   └── analytics/        # ANALYTICS UI
├── platform/
│   ├── subscription/     # Platform subscription UI
│   └── billing/          # Platform billing UI
├── mobile/               # MOBILE_APP components
├── communication/        # COMMUNICATION UI
└── superadmin/
    └── features/         # Feature management UI
```

### 🔐 Permission Levels

| Level | Code Usage | Description |
|-------|------------|-------------|
| `NONE` | Feature completely disabled | No access to any capabilities |
| `READ` | View-only access | Can view data but not modify |
| `LIMITED` | Restricted functionality | Some capabilities disabled |
| `FULL` | Complete access | All capabilities available |

### 📝 Feature Capability Checking

```typescript
// In your components or services
const canAccessMeasurements = availableCapabilities.includes('measurements');
const canTransferMembers = availableCapabilities.includes('member_transfer');
const hasPayrollAccess = availableCapabilities.includes('payroll_management');

// Conditional rendering based on capabilities
{canAccessMeasurements && (
  <MeasurementTrackingComponent />
)}
```

### 🏗️ Adding New Features

1. **Define Feature in Seed**: Add to `prisma/seed.ts`
2. **Create Feature Guard**: Add to `featureGuards` object
3. **Implement API Routes**: Create protected routes with guards
4. **Add Database Models**: If needed for the feature
5. **Create UI Components**: With capability-based rendering
6. **Update Documentation**: Add to this file

### 🧪 Testing Features

```typescript
// Test feature access
describe('Member Management Feature', () => {
  it('should allow basic profiles for tier 1', async () => {
    const result = await checkFeatureAccess(
      mockContext,
      'MEMBER_MANAGEMENT',
      PermissionLevel.FULL,
      'basic_profiles'
    );
    expect(result.hasAccess).toBe(true);
  });
  
  it('should deny measurements for tier 1', async () => {
    const result = await checkFeatureAccess(
      mockTier1Context,
      'MEMBER_MANAGEMENT', 
      PermissionLevel.FULL,
      'measurements'
    );
    expect(result.hasAccess).toBe(false);
  });
});
```

---

*This documentation is automatically generated based on the platform's feature definitions and is updated with each release.*