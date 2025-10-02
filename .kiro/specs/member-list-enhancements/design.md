# Design Document

## Overview

This design document outlines the technical approach for enhancing the members management page with outstanding amount tracking, invite status management, enhanced statistics, and improved filtering capabilities. The solution builds upon the existing member management system while adding new financial visibility and member onboarding tracking features.

## Architecture

### High-Level Architecture

The enhancement follows the existing architecture pattern:
- **Frontend**: React components with TypeScript, using existing UI patterns
- **Backend**: tRPC API endpoints with Prisma ORM for database operations
- **Database**: PostgreSQL with existing schema extensions
- **State Management**: React state with tRPC query caching

### Data Flow

1. **Member Data Retrieval**: Enhanced API endpoints fetch member data with financial and invite information
2. **Client-Side Processing**: React components process and display enhanced member data
3. **Real-Time Updates**: tRPC queries automatically refresh when data changes
4. **Filtering & Sorting**: Client-side filtering combined with server-side optimization

## Components and Interfaces

### Frontend Components

#### Updated Member Display Components

**MemberTableRow Updates**
- Add outstanding amount column with visual indicators
- Add invite status column with status badges
- Display plan pricing with discount information
- Show payment history indicators

**MemberCard Updates**
- Add financial summary section showing outstanding amounts
- Display invite status badges
- Show discount badges when applicable
- Update payment status indicators

**MembersDirectory Updates**
- Update member data interface to include new fields
- Add outstanding amount calculations
- Integrate invite status tracking

#### New Filter Components

**OutstandingAmountFilter**
```typescript
interface OutstandingAmountFilter {
  type: 'all' | 'has_outstanding' | 'no_outstanding' | 'high_amount';
  threshold?: number; // For high_amount filter
}
```

**InviteStatusFilter**
```typescript
interface InviteStatusFilter {
  status: 'all' | 'pending' | 'accepted' | 'expired' | 'direct';
}
```

#### Updated Statistics Components

**StatsCard Updates**
- Add "Outstanding Amount" stat card
- Add "Invited Members" stat card
- Update existing cards with filtered data support

### Backend API Enhancements

#### Updated Member Data Interface

```typescript
interface Member {
  // Existing fields
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  joinDate: Date;
  plan?: PlanInfo;
  subscription?: SubscriptionInfo;
  
  // New financial fields
  outstandingAmount: number;
  totalPaid: number;
  originalPlanPrice: number;
  discountAmount?: number;
  discountType?: 'PERCENTAGE' | 'FIXED';
  hasDiscount: boolean;
  
  // New invite fields
  inviteStatus: 'pending' | 'accepted' | 'expired' | 'direct';
  inviteDate?: Date;
  inviteAcceptedDate?: Date;
  
  // Updated payment info
  paymentHistory: PaymentSummary[];
  lastPaymentDate?: Date;
  nextBillingDate?: Date;
}
```

#### API Endpoint Enhancements

**Updated getMembers Endpoint**
```typescript
// Add new query parameters
interface GetMembersInput {
  // Existing parameters
  gymId: string;
  search?: string;
  status?: string[];
  planIds?: string[];
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
  
  // New filter parameters
  outstandingAmountFilter?: OutstandingAmountFilter;
  inviteStatusFilter?: InviteStatusFilter;
  hasDiscount?: boolean;
}
```

**Updated getMemberStats Endpoint**
```typescript
interface MemberStats {
  // Existing stats
  totalMembers: number;
  activeMembers: number;
  monthlyRevenue: number;
  avgVisitsPerMonth: number;
  expiredMembers: number;
  
  // New stats
  totalOutstandingAmount: number;
  invitedMembers: number;
  pendingInvites: number;
  acceptedInvites: number;
  expiredInvites: number;
  membersWithDiscounts: number;
  averageDiscount: number;
}
```

## Data Models

### Database Schema Usage

The existing schema already supports most required fields through the `GymSubscription` and `Payment` models:

**Existing Fields Used:**
- `GymSubscription.totalPaid` - Amount paid by member
- `GymSubscription.outstandingAmount` - Outstanding balance
- `Payment.discountAmount` - Discount applied
- `Payment.originalAmount` - Original plan price
- `Payment.finalAmount` - Final amount after discount
- `MemberInvite.inviteStatus` - Invitation status
- `MemberInvite.createdAt` - Invitation date

**Calculated Fields:**
- Outstanding Amount: `plan.price - subscription.totalPaid`
- Has Discount: `payment.discountAmount > 0`
- Invite Status: Derived from `MemberInvite` relationship

### Data Transformation Logic

#### Outstanding Amount Calculation
```typescript
function calculateOutstandingAmount(subscription: GymSubscription, plan: GymPlan): number {
  const planPrice = plan.price;
  const totalPaid = subscription.totalPaid || 0;
  return Math.max(0, planPrice - totalPaid);
}
```

#### Invite Status Determination
```typescript
function determineInviteStatus(memberProfile: MemberProfile, memberInvites: MemberInvite[]): InviteStatus {
  const invite = memberInvites.find(inv => inv.createdMemberProfileId === memberProfile.id);
  
  if (!invite) return 'direct';
  
  switch (invite.inviteStatus) {
    case 'PENDING':
      return new Date() > new Date(invite.createdAt.getTime() + 7 * 24 * 60 * 60 * 1000) 
        ? 'expired' 
        : 'pending';
    case 'ACCEPTED':
      return 'accepted';
    default:
      return 'expired';
  }
}
```

#### Discount Information Extraction
```typescript
function extractDiscountInfo(payments: Payment[]): DiscountInfo {
  const latestPayment = payments[0];
  if (!latestPayment || !latestPayment.discountAmount) {
    return { hasDiscount: false };
  }
  
  return {
    hasDiscount: true,
    discountAmount: latestPayment.discountAmount,
    originalAmount: latestPayment.originalAmount || latestPayment.amount,
    finalAmount: latestPayment.finalAmount || latestPayment.amount,
    discountType: latestPayment.discountType,
  };
}
```

## Error Handling

### API Error Handling
- Graceful degradation when financial data is unavailable
- Fallback values for missing payment information
- Error boundaries for component failures
- Loading states for enhanced data fetching

### Data Validation
- Validate outstanding amount calculations
- Ensure invite status consistency
- Verify discount calculations
- Handle edge cases for missing data

## Testing Strategy

### Unit Tests
- Outstanding amount calculation functions
- Invite status determination logic
- Discount information extraction
- Filter and sort functionality

### Integration Tests
- Enhanced API endpoints with new parameters
- Database queries with financial data joins
- Component rendering with new data fields
- Filter combinations and edge cases

### Component Tests
- Updated MemberTableRow with new columns
- Updated MemberCard with financial information
- New filter components functionality
- Stats cards with enhanced data

### End-to-End Tests
- Complete member management workflow with new features
- Filtering and sorting with enhanced criteria
- Outstanding amount tracking accuracy
- Invite status management flow

## Performance Considerations

### Database Optimization
- Add indexes for outstanding amount queries
- Optimize joins for payment and invite data
- Use database aggregations for statistics
- Implement query result caching

### Frontend Optimization
- Lazy loading for updated member data
- Memoization of calculation functions
- Efficient re-rendering with React.memo
- Pagination for large member lists

### Caching Strategy
- tRPC query caching for member data
- Browser caching for static discount badges
- Server-side caching for statistics
- Invalidation strategies for real-time updates

## Security Considerations

### Data Access Control
- Ensure gym-scoped access to financial data
- Validate user permissions for outstanding amounts
- Protect sensitive payment information
- Audit trail for financial data access

### Input Validation
- Sanitize filter parameters
- Validate outstanding amount thresholds
- Prevent SQL injection in updated queries
- Rate limiting for updated API endpoints

## Migration Strategy

### Backward Compatibility
- Maintain existing API contracts
- Gradual rollout of new features
- Feature flags for new functionality
- Fallback to existing behavior when needed

### Data Migration
- Calculate initial outstanding amounts for existing members
- Populate invite status for historical data
- Migrate existing discount information
- Validate data consistency after migration