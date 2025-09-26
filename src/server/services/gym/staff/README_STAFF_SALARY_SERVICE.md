# Staff Salary Service

## Overview

The Staff Salary Service provides comprehensive salary information, payroll history, and benefits data for staff members in the staff panel. It integrates with existing payroll and staff profile services to deliver real-time salary data that syncs with the admin panel.

## Features

### 1. Salary Overview
- Current salary information (amount, type, currency, period)
- Year-to-date earnings with percentage changes
- Bonuses and incentives tracking
- Deductions summary with trends

### 2. Payroll History
- Paginated payroll records
- Filtering by status, pay period, and amount range
- Complete payroll breakdown including deductions
- Real-time status updates

### 3. Staff Benefits
- Employment benefits (leave entitlements, holidays)
- Benefit tags and descriptions
- Deduction policies with calculation details
- Benefits configuration from employment details

### 4. Salary Statistics
- Current vs previous month comparisons
- Year-to-date totals and averages
- Trend analysis for gross pay, net pay, and deductions
- Performance metrics over time

### 5. Payslip Generation
- PDF payslip generation for specific payroll records
- Secure access control (staff can only access their own payslips)
- Complete payroll breakdown in payslip format

## API Methods

### `getStaffSalaryOverview(ctx, staffId, gymId)`
Returns comprehensive salary overview including current salary, YTD earnings, bonuses, and deductions.

**Parameters:**
- `ctx`: ServiceContext with user and Prisma client
- `staffId`: Staff member ID
- `gymId`: Gym ID for access validation

**Returns:** `SalaryOverview` object

### `getStaffPayrollHistory(ctx, staffId, gymId, filters?, pagination?)`
Returns paginated payroll history with optional filtering.

**Parameters:**
- `ctx`: ServiceContext
- `staffId`: Staff member ID
- `gymId`: Gym ID
- `filters`: Optional PayrollFilters (status, period, amount range)
- `pagination`: Optional pagination (limit, offset)

**Returns:** `{ records: PayrollRecord[], total: number }`

### `getStaffBenefits(ctx, staffId, gymId)`
Returns staff benefits information including leave entitlements and deduction policies.

**Parameters:**
- `ctx`: ServiceContext
- `staffId`: Staff member ID
- `gymId`: Gym ID

**Returns:** `StaffBenefits` object

### `getStaffSalaryStats(ctx, staffId, gymId, period)`
Returns salary statistics and trends for a specific time period.

**Parameters:**
- `ctx`: ServiceContext
- `staffId`: Staff member ID
- `gymId`: Gym ID
- `period`: TimePeriod object with start and end dates

**Returns:** `SalaryStats` object

### `generatePayslip(ctx, staffId, payrollId)`
Generates payslip data for a specific payroll record.

**Parameters:**
- `ctx`: ServiceContext
- `staffId`: Staff member ID (for access validation)
- `payrollId`: Payroll record ID

**Returns:** `{ payslipUrl: string, payslipData: any }`

## Security Features

### Access Control
- Staff members can only access their own salary data
- Gym-level access validation
- Role-based permission checking

### Data Validation
- Employment details validation
- Staff profile existence verification
- Payroll record ownership validation

### Error Handling
- Comprehensive error types with specific codes
- Structured error responses
- Audit trail for all operations

## Integration Points

### Existing Services
- **PayrollService**: For payroll calculations and records
- **EnhancedStaffService**: For staff profile and employment details
- **AttendanceService**: For attendance-based calculations

### Database Tables
- `staffProfile`: Staff information and employment details
- `staffPayroll`: Payroll records and calculations
- `userRole`: Role and gym access validation

## Usage Example

```typescript
import { staffSalaryService } from '@/server/services/gym/staff/staffSalaryService';

// Get salary overview
const salaryOverview = await staffSalaryService.getStaffSalaryOverview(
  ctx,
  'staff-123',
  'gym-456'
);

// Get payroll history with filters
const payrollHistory = await staffSalaryService.getStaffPayrollHistory(
  ctx,
  'staff-123',
  'gym-456',
  {
    status: [PayrollStatus.PAID, PayrollStatus.APPROVED],
    payPeriod: {
      start: new Date('2024-01-01'),
      end: new Date('2024-12-31')
    }
  },
  { limit: 20, offset: 0 }
);

// Get staff benefits
const benefits = await staffSalaryService.getStaffBenefits(
  ctx,
  'staff-123',
  'gym-456'
);
```

## Error Handling

The service uses structured error handling with specific error codes:

- `STAFF_NOT_FOUND`: Staff member not found
- `ACCESS_DENIED`: Access denied to salary data
- `PAYROLL_NOT_FOUND`: Payroll record not found
- `INVALID_SALARY_DATA`: Invalid employment details

All errors are wrapped with `withServiceErrorHandling` for consistent error responses.

## Testing

The service includes comprehensive unit tests and integration tests:

- Unit tests with mocked dependencies
- Integration tests for service instantiation
- Error scenario testing
- Data transformation validation

## Future Enhancements

1. **PDF Generation**: Implement actual PDF generation for payslips
2. **Real-time Notifications**: Add WebSocket support for real-time updates
3. **Advanced Analytics**: Add more detailed salary analytics and reporting
4. **Export Features**: Add CSV/Excel export for payroll history
5. **Caching**: Implement caching for frequently accessed salary data