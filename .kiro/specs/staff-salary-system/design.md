# Design Document

## Overview

The Staff Salary System transforms existing hardcoded UI components into a fully functional salary management interface for staff members. The system integrates with the existing payroll infrastructure, employment details, and admin panel to provide real-time salary information, payroll history, and benefits overview. The design leverages existing tRPC patterns, payroll services, and database schemas while ensuring data consistency between staff and admin views.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    A[Staff Panel UI] --> B[tRPC Client]
    B --> C[Staff Salary Router]
    C --> D[Staff Salary Service]
    D --> E[Payroll Service]
    D --> F[Staff Profile Service]
    E --> G[Database - Payroll Records]
    F --> H[Database - Staff Profiles]
    
    I[Admin Panel] --> J[Admin tRPC Client]
    J --> K[Admin Payroll Router]
    K --> L[Payroll Calculation Service]
    L --> G
    
    M[Real-time Sync] --> N[WebSocket/SSE]
    N --> A
    N --> I
```

### Data Flow

1. **Staff Panel Request**: Staff member accesses salary page
2. **Authentication**: Verify staff member identity and gym access
3. **Data Retrieval**: Fetch employment details and payroll records
4. **Real-time Updates**: Subscribe to payroll changes from admin panel
5. **PDF Generation**: Generate payslips on demand
6. **Sync Mechanism**: Ensure data consistency between staff and admin views

## Components and Interfaces

### Frontend Components

#### 1. Enhanced Salary Components
- **SalaryOverview**: Displays real salary data from employment details and payroll calculations
- **PayrollHistory**: Shows actual payroll records with filtering and pagination
- **BenefitsOverview**: Displays employment benefits and deduction breakdown
- **SalaryHeader**: Provides period selection and payslip download functionality

#### 2. New Components
- **PayslipGenerator**: Handles PDF generation for payslips
- **SalaryNotifications**: Displays payroll-related notifications
- **SalaryErrorBoundary**: Error handling for salary-related operations
- **SalaryLoadingStates**: Loading skeletons for async operations

### Backend Services

#### 1. Staff Salary Service
```typescript
interface StaffSalaryService {
  getStaffSalaryOverview(staffId: string, gymId: string): Promise<SalaryOverview>
  getStaffPayrollHistory(staffId: string, gymId: string, filters: PayrollFilters): Promise<PayrollHistory>
  getStaffBenefits(staffId: string, gymId: string): Promise<StaffBenefits>
  generatePayslip(staffId: string, payrollId: string): Promise<PayslipPDF>
  getStaffSalaryStats(staffId: string, gymId: string, period: TimePeriod): Promise<SalaryStats>
}
```

#### 2. Staff Salary Router (tRPC)
```typescript
export const staffSalaryRouter = router({
  getSalaryOverview: protectedProcedure
    .input(z.object({ gymId: z.string() }))
    .query(async ({ input, ctx }) => { /* implementation */ }),
    
  getPayrollHistory: protectedProcedure
    .input(z.object({ 
      gymId: z.string(),
      filters: payrollFiltersSchema.optional(),
      pagination: paginationSchema.optional()
    }))
    .query(async ({ input, ctx }) => { /* implementation */ }),
    
  downloadPayslip: protectedProcedure
    .input(z.object({ 
      gymId: z.string(),
      payrollId: z.string()
    }))
    .mutation(async ({ input, ctx }) => { /* implementation */ })
})
```

## Data Models

### 1. Salary Overview Data
```typescript
interface SalaryOverview {
  currentSalary: {
    amount: number
    type: SalaryType
    currency: string
    period: string
  }
  yearToDateEarnings: {
    total: number
    change: number
    changeType: 'positive' | 'negative'
  }
  bonusesAndIncentives: {
    total: number
    change: number
    changeType: 'positive' | 'negative'
  }
  deductions: {
    total: number
    change: number
    changeType: 'positive' | 'negative'
  }
}
```

### 2. Staff Benefits Data
```typescript
interface StaffBenefits {
  employmentBenefits: {
    annualLeave: number
    sickLeave: number
    personalLeave?: number
    paidHolidays: string[]
  }
  benefitTags: string[]
  deductionPolicies: {
    id: string
    name: string
    type: DeductionType
    amount: number
    description?: string
    calculationBasis?: string
  }[]
}
```

### 3. Payroll History Data
```typescript
interface PayrollHistoryRecord {
  id: string
  payPeriod: {
    start: Date
    end: Date
  }
  payDate: Date
  grossPay: number
  deductions: number
  netPay: number
  status: PayrollStatus
  payslipId: string
  breakdown: {
    basePay: number
    overtimePay: number
    bonuses: number
    deductionDetails: PayrollDeduction[]
  }
}
```

## Error Handling

### 1. Error Types
```typescript
enum StaffSalaryErrorCode {
  STAFF_NOT_FOUND = 'STAFF_NOT_FOUND',
  EMPLOYMENT_DETAILS_MISSING = 'EMPLOYMENT_DETAILS_MISSING',
  PAYROLL_ACCESS_DENIED = 'PAYROLL_ACCESS_DENIED',
  PAYSLIP_GENERATION_FAILED = 'PAYSLIP_GENERATION_FAILED',
  SYNC_FAILURE = 'SYNC_FAILURE'
}
```

### 2. Error Handling Strategy
- **Client-side**: Error boundaries with fallback UI
- **Server-side**: Structured error responses with retry mechanisms
- **Real-time**: Connection failure handling with automatic reconnection
- **PDF Generation**: Graceful degradation with error notifications

## Testing Strategy

### 1. Unit Tests
- **Service Layer**: Test salary calculations and data transformations
- **Component Layer**: Test UI components with mock data
- **Router Layer**: Test tRPC endpoints with various scenarios

### 2. Integration Tests
- **Database Integration**: Test payroll data retrieval and filtering
- **PDF Generation**: Test payslip generation with real data
- **Real-time Sync**: Test data consistency between staff and admin panels

### 3. End-to-End Tests
- **Complete Salary Flow**: Test from staff login to payslip download
- **Admin-Staff Sync**: Test real-time updates between panels
- **Error Scenarios**: Test error handling and recovery

## Security Considerations

### 1. Data Access Control
- **Staff Isolation**: Ensure staff can only access their own salary data
- **Gym Boundary**: Verify staff belongs to the requested gym
- **Role Verification**: Validate staff role and permissions

### 2. Sensitive Data Protection
- **Salary Information**: Encrypt sensitive salary data in transit
- **Payslip Downloads**: Secure PDF generation and delivery
- **Audit Trail**: Log all salary data access and modifications

### 3. API Security
- **Input Validation**: Validate all tRPC inputs with Zod schemas
- **Rate Limiting**: Prevent abuse of payslip generation endpoints
- **Authentication**: Ensure proper Clerk authentication for all requests

## Performance Optimization

### 1. Data Caching
- **Salary Overview**: Cache frequently accessed salary data
- **Payroll History**: Implement pagination and lazy loading
- **PDF Generation**: Cache generated payslips for repeated downloads

### 2. Database Optimization
- **Query Optimization**: Efficient queries for payroll history
- **Indexing**: Proper indexes on staff and payroll tables
- **Connection Pooling**: Optimize database connections

### 3. Real-time Updates
- **Selective Updates**: Only sync changed data
- **Debouncing**: Prevent excessive update notifications
- **Connection Management**: Efficient WebSocket/SSE connections

## Integration Points

### 1. Existing Systems
- **Payroll Service**: Leverage existing payroll calculation logic
- **Staff Profile Service**: Use existing staff data management
- **Admin Panel**: Integrate with existing admin payroll interface

### 2. Real-time Synchronization
- **Data Consistency**: Ensure staff and admin views are synchronized
- **Update Propagation**: Propagate payroll changes to staff panel
- **Conflict Resolution**: Handle concurrent updates gracefully

### 3. PDF Generation
- **Template System**: Use consistent payslip templates
- **Data Formatting**: Format salary data for PDF output
- **Download Management**: Secure and efficient file delivery

## Deployment Considerations

### 1. Database Migrations
- No new tables required (using existing payroll and staff schemas)
- Potential indexes for performance optimization

### 2. Environment Configuration
- PDF generation service configuration
- Real-time sync service setup
- Caching layer configuration

### 3. Monitoring and Logging
- Salary data access logging
- PDF generation monitoring
- Real-time sync health checks
- Performance metrics tracking