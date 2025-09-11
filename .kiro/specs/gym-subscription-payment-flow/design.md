# Design Document

## Overview

This design implements a comprehensive manual gym subscription and payment management system that builds upon the existing Repset architecture. The system provides gym admins with powerful tools to manage member subscriptions, record payments manually, and track financial records while preparing for future automated payment gateway integration.

The design leverages the existing tRPC architecture, Prisma database models, and React component patterns established in the codebase. It extends the current member management system with subscription lifecycle management, payment recording capabilities, and financial reporting features.

## Architecture

### System Components

```
┌─────────────────────────────────────────────────────────────────┐
│                     Frontend Layer                              │
├─────────────────────────────────────────────────────────────────┤
│  Admin Subscription Management UI                               │
│  ├── Member Directory (Enhanced)                                │
│  ├── Subscription Management Modal                              │
│  ├── Payment Recording Modal                                    │
│  ├── Financial Dashboard                                        │
│  └── Member Subscription Portal                                 │
├─────────────────────────────────────────────────────────────────┤
│                     tRPC API Layer                              │
├─────────────────────────────────────────────────────────────────┤
│  Subscription Management Router                                 │
│  ├── Admin Subscription Operations                              │
│  ├── Payment Recording Operations                               │
│  ├── Financial Reporting Operations                             │
│  └── Member Subscription Viewing                                │
├─────────────────────────────────────────────────────────────────┤
│                   Service Layer                                 │
├─────────────────────────────────────────────────────────────────┤
│  Subscription Management Service                                │
│  ├── Subscription Lifecycle Management                          │
│  ├── Payment Processing Service                                 │
│  ├── Financial Calculation Service                              │
│  └── Status Automation Service                                  │
├─────────────────────────────────────────────────────────────────┤
│                   Database Layer                                │
├─────────────────────────────────────────────────────────────────┤
│  Enhanced Prisma Models                                         │
│  ├── GymSubscription (Enhanced)                                 │
│  ├── Payment (Enhanced)                                         │
│  ├── PaymentMethod (New)                                        │
│  └── SubscriptionAuditLog (New)                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Integration Points

The system integrates with existing Repset components:

1. **Member Management System**: Extends the current member directory with subscription status indicators
2. **Member Invite System**: Leverages existing invite flow for subscription and payment creation
3. **Dashboard Statistics**: Fixes revenue calculation discrepancies and integrates accurate subscription metrics
4. **User Role System**: Uses existing gym admin permissions for subscription management
5. **Notification System**: Extends existing notifications for subscription events
6. **Revenue Calculation**: Unifies revenue calculations across dashboard and member pages to show actual payment amounts

## Components and Interfaces

### Frontend Components

#### 1. Enhanced Member Directory
**Location**: `src/components/admin/management/members/MembersDirectory.tsx`

**Enhancements**:
- Add subscription status column with visual indicators
- Add subscription actions dropdown for each member
- Integrate subscription filters in existing filter system
- Display payment status and next billing information

**New Props**:
```typescript
interface MembersDirectoryProps {
  // ... existing props
  onSubscriptionManage: (memberId: string) => void;
  onPaymentRecord: (memberId: string) => void;
  subscriptionFilters: SubscriptionFilters;
}
```

#### 2. Subscription Management Modal
**Location**: `src/components/admin/management/members/SubscriptionManagementModal.tsx`

**Purpose**: Comprehensive subscription lifecycle management for admins

**Features**:
- Create new subscriptions for members
- Update existing subscription status
- Modify subscription dates and billing cycles
- View subscription history
- Handle subscription cancellations and suspensions

**Interface**:
```typescript
interface SubscriptionManagementModalProps {
  isOpen: boolean;
  memberId: string | null;
  onClose: () => void;
  onSuccess: () => void;
}
```

#### 3. Payment Recording Modal
**Location**: `src/components/admin/management/members/PaymentRecordingModal.tsx`

**Purpose**: Manual payment recording with comprehensive details

**Features**:
- Record payments with multiple payment types
- Apply discounts with percentage or fixed amounts
- Generate payment receipts
- Link payments to subscriptions automatically
- Support for partial payments and payment plans

**Interface**:
```typescript
interface PaymentRecordingModalProps {
  isOpen: boolean;
  memberId: string | null;
  subscriptionId?: string | null;
  onClose: () => void;
  onSuccess: () => void;
}
```

#### 4. Enhanced Revenue Calculation System
**Locations**: 
- `src/components/admin/dashboard/` (Dashboard revenue cards)
- `src/components/admin/management/members/` (Member page revenue)

**Purpose**: Fix revenue calculation discrepancies and provide accurate financial reporting

**Current Issue**: 
- Dashboard shows correct actual payment amounts
- Member page shows subscription plan amounts (ignoring discounts)
- Need to standardize to show actual payment amounts everywhere

**Enhanced Features**:
- Unified revenue calculation service
- Actual vs. planned revenue comparison
- Discount impact analytics
- Payment method breakdowns
- Real-time financial KPIs with accurate calculations

#### 5. Member Subscription Portal
**Location**: `src/components/member/subscription/SubscriptionPortal.tsx`

**Purpose**: Member-facing subscription information display

**Features**:
- Current subscription details and status
- Payment history viewing
- Available plans display
- Renewal reminders and contact information

### Backend Services

#### 1. Subscription Management Service
**Location**: `src/server/services/gym/subscription/subscriptionManagementService.ts`

**Responsibilities**:
- Subscription CRUD operations
- Status automation and lifecycle management
- Subscription validation and business rules
- Integration with payment processing

**Key Methods**:
```typescript
class SubscriptionManagementService {
  async createSubscription(data: CreateSubscriptionInput): Promise<GymSubscription>
  async updateSubscriptionStatus(id: string, status: SubscriptionStatus): Promise<GymSubscription>
  async extendSubscription(id: string, extensionDays: number): Promise<GymSubscription>
  async cancelSubscription(id: string, reason: string): Promise<GymSubscription>
  async getSubscriptionsByGym(gymId: string, filters: SubscriptionFilters): Promise<GymSubscription[]>
}
```

#### 2. Payment Processing Service
**Location**: `src/server/services/gym/payment/paymentProcessingService.ts`

**Responsibilities**:
- Manual payment recording
- Payment validation and processing
- Discount calculations
- Receipt generation
- Payment-subscription linking

**Key Methods**:
```typescript
class PaymentProcessingService {
  async recordManualPayment(data: RecordPaymentInput): Promise<Payment>
  async calculateDiscountedAmount(amount: number, discount: DiscountInput): Promise<number>
  async linkPaymentToSubscription(paymentId: string, subscriptionId: string): Promise<void>
  async generatePaymentReceipt(paymentId: string): Promise<PaymentReceipt>
  async getPaymentHistory(filters: PaymentFilters): Promise<Payment[]>
}
```

#### 3. Financial Reporting Service
**Location**: `src/server/services/gym/financial/financialReportingService.ts`

**Responsibilities**:
- Accurate revenue calculations based on actual payments (not subscription amounts)
- Financial report generation with discount impact analysis
- Subscription metrics calculation
- Export functionality for accounting
- Unified revenue calculation across dashboard and member pages

**Key Methods**:
```typescript
class FinancialReportingService {
  async getActualRevenueAnalytics(gymId: string, dateRange: DateRange): Promise<RevenueAnalytics>
  async getRevenueComparison(gymId: string): Promise<{ actual: number, planned: number, discountImpact: number }>
  async getSubscriptionMetrics(gymId: string): Promise<SubscriptionMetrics>
  async generateFinancialReport(gymId: string, reportType: ReportType): Promise<FinancialReport>
  async exportPaymentData(gymId: string, format: ExportFormat): Promise<ExportData>
  async calculateMemberActualRevenue(memberId: string, gymId: string): Promise<number>
}
```

### tRPC Router Structure

#### Subscription Management Router
**Location**: `src/server/api/routers/gym/subscription/subscriptionManagement.ts`

```typescript
export const subscriptionManagementRouter = router({
  // Admin Operations
  createSubscription: adminProcedure
    .input(createSubscriptionSchema)
    .mutation(async ({ ctx, input }) => { /* implementation */ }),
    
  updateSubscriptionStatus: adminProcedure
    .input(updateSubscriptionStatusSchema)
    .mutation(async ({ ctx, input }) => { /* implementation */ }),
    
  getGymSubscriptions: adminProcedure
    .input(getGymSubscriptionsSchema)
    .query(async ({ ctx, input }) => { /* implementation */ }),
    
  // Payment Operations
  recordPayment: adminProcedure
    .input(recordPaymentSchema)
    .mutation(async ({ ctx, input }) => { /* implementation */ }),
    
  getPaymentHistory: adminProcedure
    .input(getPaymentHistorySchema)
    .query(async ({ ctx, input }) => { /* implementation */ }),
    
  // Financial Reporting
  getActualRevenueAnalytics: adminProcedure
    .input(getFinancialAnalyticsSchema)
    .query(async ({ ctx, input }) => { /* implementation */ }),
    
  getRevenueComparison: adminProcedure
    .input(getRevenueComparisonSchema)
    .query(async ({ ctx, input }) => { /* implementation */ }),
    
  getMemberActualRevenue: adminProcedure
    .input(getMemberRevenueSchema)
    .query(async ({ ctx, input }) => { /* implementation */ }),
    
  // Member Operations
  getMemberSubscription: gymProcedure
    .input(getMemberSubscriptionSchema)
    .query(async ({ ctx, input }) => { /* implementation */ }),
});
```

## Data Models

### Enhanced Database Schema

#### 1. Payment Model Enhancements
```prisma
model Payment {
  // ... existing fields
  
  // New fields for manual payment management
  paymentType        PaymentType       @default(CASH)
  discountAmount     Float?            @default(0)
  discountType       DiscountType?
  discountReason     String?
  originalAmount     Float?
  finalAmount        Float             // Amount after discount
  isManual           Boolean           @default(true)
  recordedByAdminId  String?
  recordedByAdmin    AdminProfile?     @relation(fields: [recordedByAdminId], references: [id])
  receiptNumber      String?           @unique
  notes              String?
  
  // Future gateway integration fields
  gatewayProvider    String?           // "razorpay", "stripe", etc.
  gatewayTransactionId String?
  gatewayStatus      String?
  gatewayResponse    Json?
  
  @@index([paymentType])
  @@index([recordedByAdminId])
  @@index([receiptNumber])
}

enum PaymentType {
  CASH
  BANK_TRANSFER
  UPI
  CARD
  CHEQUE
  ONLINE
  OTHER
}

enum DiscountType {
  PERCENTAGE
  FIXED_AMOUNT
}
```

#### 2. GymSubscription Model Enhancements
```prisma
model GymSubscription {
  // ... existing fields
  
  // Enhanced subscription management fields
  autoRenewal        Boolean           @default(false)
  gracePeriodDays    Int               @default(0)
  suspendedAt        DateTime?
  suspensionReason   String?
  cancelledAt        DateTime?
  cancellationReason String?
  lastStatusChange   DateTime          @default(now())
  statusChangedBy    String?
  statusChangeReason String?
  
  // Payment tracking
  totalPaid          Float             @default(0)
  outstandingAmount  Float             @default(0)
  lastPaymentDate    DateTime?
  
  // Audit trail
  auditLogs          SubscriptionAuditLog[]
  
  @@index([autoRenewal])
  @@index([suspendedAt])
  @@index([lastPaymentDate])
}
```

#### 3. New Audit Log Model
```prisma
model SubscriptionAuditLog {
  id               String            @id @default(cuid())
  subscriptionId   String
  subscription     GymSubscription   @relation(fields: [subscriptionId], references: [id], onDelete: Cascade)
  action           AuditAction
  oldValue         Json?
  newValue         Json?
  reason           String?
  performedBy      String
  performedByUser  User              @relation(fields: [performedBy], references: [id])
  createdAt        DateTime          @default(now())
  
  @@index([subscriptionId])
  @@index([performedBy])
  @@index([createdAt])
}

enum AuditAction {
  CREATED
  STATUS_CHANGED
  EXTENDED
  SUSPENDED
  CANCELLED
  PAYMENT_RECORDED
  DISCOUNT_APPLIED
}
```

#### 4. Payment Method Configuration
```prisma
model PaymentMethodConfig {
  id          String      @id @default(cuid())
  gymId       String
  gym         Gym         @relation(fields: [gymId], references: [id], onDelete: Cascade)
  type        PaymentType
  isEnabled   Boolean     @default(true)
  displayName String
  description String?
  sortOrder   Int         @default(0)
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt
  
  @@unique([gymId, type])
  @@index([gymId])
}
```

## Error Handling

### Error Types and Handling Strategy

#### 1. Subscription Management Errors
```typescript
enum SubscriptionErrorCode {
  SUBSCRIPTION_NOT_FOUND = "SUBSCRIPTION_NOT_FOUND",
  INVALID_STATUS_TRANSITION = "INVALID_STATUS_TRANSITION",
  SUBSCRIPTION_ALREADY_EXISTS = "SUBSCRIPTION_ALREADY_EXISTS",
  PLAN_NOT_AVAILABLE = "PLAN_NOT_AVAILABLE",
  INVALID_DATE_RANGE = "INVALID_DATE_RANGE"
}
```

#### 2. Payment Processing Errors
```typescript
enum PaymentErrorCode {
  INVALID_PAYMENT_AMOUNT = "INVALID_PAYMENT_AMOUNT",
  DISCOUNT_EXCEEDS_AMOUNT = "DISCOUNT_EXCEEDS_AMOUNT",
  PAYMENT_ALREADY_RECORDED = "PAYMENT_ALREADY_RECORDED",
  INSUFFICIENT_PERMISSIONS = "INSUFFICIENT_PERMISSIONS",
  INVALID_PAYMENT_TYPE = "INVALID_PAYMENT_TYPE"
}
```

#### 3. Error Handling Implementation
```typescript
export class SubscriptionError extends Error {
  constructor(
    public code: SubscriptionErrorCode,
    message: string,
    public context?: Record<string, any>
  ) {
    super(message);
    this.name = 'SubscriptionError';
  }
}

export function handleSubscriptionError(error: unknown): TRPCError {
  if (error instanceof SubscriptionError) {
    return new TRPCError({
      code: 'BAD_REQUEST',
      message: error.message,
      cause: error.context
    });
  }
  
  // Handle other error types...
  return new TRPCError({
    code: 'INTERNAL_SERVER_ERROR',
    message: 'An unexpected error occurred'
  });
}
```

## Testing Strategy

### Unit Testing

#### 1. Service Layer Testing
```typescript
describe('SubscriptionManagementService', () => {
  describe('createSubscription', () => {
    it('should create subscription with valid data');
    it('should throw error for invalid plan');
    it('should handle duplicate subscriptions');
  });
  
  describe('updateSubscriptionStatus', () => {
    it('should update status with valid transition');
    it('should reject invalid status transitions');
    it('should create audit log entry');
  });
});
```

#### 2. Payment Processing Testing
```typescript
describe('PaymentProcessingService', () => {
  describe('recordManualPayment', () => {
    it('should record payment with correct calculations');
    it('should apply discounts correctly');
    it('should link payment to subscription');
    it('should generate receipt number');
  });
});
```

### Integration Testing

#### 1. tRPC Router Testing
```typescript
describe('Subscription Management Router', () => {
  it('should create subscription through API');
  it('should enforce admin permissions');
  it('should validate input schemas');
  it('should handle database errors gracefully');
});
```

#### 2. Database Integration Testing
```typescript
describe('Database Operations', () => {
  it('should maintain referential integrity');
  it('should handle concurrent updates');
  it('should create proper audit trails');
});
```

### End-to-End Testing

#### 1. Admin Workflow Testing
- Complete subscription creation flow
- Payment recording and receipt generation
- Status updates and member access changes
- Financial reporting accuracy

#### 2. Member Experience Testing
- Subscription information display
- Payment history viewing
- Plan comparison functionality

## Performance Considerations

### Database Optimization

#### 1. Indexing Strategy
```sql
-- Subscription queries optimization
CREATE INDEX idx_gym_subscription_status_gym ON gym_subscription(status, plan_id);
CREATE INDEX idx_gym_subscription_member_status ON gym_subscription(member_profile_id, status);
CREATE INDEX idx_gym_subscription_expiry ON gym_subscription(current_period_end) WHERE status = 'ACTIVE';

-- Payment queries optimization
CREATE INDEX idx_payment_gym_date ON payment(gym_id, created_at);
CREATE INDEX idx_payment_type_status ON payment(payment_type, status);
CREATE INDEX idx_payment_subscription ON payment(gym_subscription_id);
```

#### 2. Query Optimization
- Use proper includes and selects in Prisma queries
- Implement pagination for large datasets
- Cache frequently accessed data
- Use database views for complex reporting queries

### Frontend Performance

#### 1. Component Optimization
- Implement React.memo for expensive components
- Use useMemo for complex calculations
- Implement virtual scrolling for large member lists
- Lazy load subscription details

#### 2. Data Fetching Optimization
- Implement proper tRPC query invalidation
- Use optimistic updates for better UX
- Implement background refetching for real-time data
- Cache subscription status calculations

### Scalability Considerations

#### 1. Database Scaling
- Partition payment tables by date
- Archive old subscription data
- Implement read replicas for reporting
- Use connection pooling

#### 2. Application Scaling
- Implement proper error boundaries
- Use background jobs for heavy calculations
- Implement rate limiting for API endpoints
- Monitor performance metrics

This design provides a comprehensive foundation for manual subscription and payment management while maintaining compatibility with existing systems and preparing for future automated payment gateway integration.