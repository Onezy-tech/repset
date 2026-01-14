# IST (Indian Standard Time) Implementation Guide

## Overview
All time-related operations in the platform now use IST (Indian Standard Time, UTC+5:30) as the default timezone. This ensures consistency across the application for Indian users.

## Key Changes

### 1. New Timezone Utility Module
**File**: `src/lib/timezone-utils.ts`

This centralized module provides all timezone-related utilities:

- `getNowIST()` - Get current date/time in IST
- `toIST(date)` - Convert any date to IST
- `formatDateIST(date, options)` - Format date in IST
- `formatDateTimeIST(date, options)` - Format date and time in IST
- `formatTimeIST(date, options)` - Format time only in IST
- `getStartOfDayIST(date)` - Get start of day in IST
- `getEndOfDayIST(date)` - Get end of day in IST
- `getStartOfMonthIST(date)` - Get start of month in IST
- `getEndOfMonthIST(date)` - Get end of month in IST
- `toISOStringIST(date)` - Format date to ISO string in IST
- `getRelativeTimeIST(date)` - Get relative time (e.g., "2 hours ago")
- `getTodayRangeIST()` - Get today's date range
- `getCurrentMonthRangeIST()` - Get current month range
- `getPreviousMonthRangeIST()` - Get previous month range
- `isTodayIST(date)` - Check if date is today
- `getDayNameIST(date)` - Get day name in IST
- `getMonthNameIST(date)` - Get month name in IST

### 2. Updated Format Utilities
**File**: `src/lib/format-utils.ts`

- `formatDate(date)` - Now uses IST timezone
- `formatDateTime(date)` - New function for date+time in IST
- `formatTime(date)` - New function for time only in IST

### 3. Updated Core Utils
**File**: `src/lib/utils.ts`

- `formatDate(date, options)` - Now includes `timeZone: "Asia/Kolkata"`
- `formatRelativeTime(date)` - Uses IST context

### 4. Updated Dashboard Utils
**File**: `src/server/utils/dashboard.ts`

All date range functions now use IST:
- `getCurrentMonthRange()`
- `getPreviousMonthRange()`
- `getCurrentDayRange()`
- `getPreviousDayRange()`

### 5. Updated UI Components
- Invitation accept page now formats dates in IST
- WhatsApp invitation templates use IST
- PDF generation service uses IST

## Usage Examples

### Basic Date Formatting
```typescript
import { formatDateIST, formatDateTimeIST, getNowIST } from '@/lib/timezone-utils';

// Get current time in IST
const now = getNowIST();

// Format date only
const dateStr = formatDateIST(new Date()); // "9 Nov 2025"

// Format date and time
const dateTimeStr = formatDateTimeIST(new Date()); // "9 Nov 2025, 10:30 PM"
```

### Date Ranges
```typescript
import { getTodayRangeIST, getCurrentMonthRangeIST } from '@/lib/timezone-utils';

// Get today's range in IST
const { startDate, endDate } = getTodayRangeIST();

// Get current month range in IST
const monthRange = getCurrentMonthRangeIST();
```

### Relative Time
```typescript
import { getRelativeTimeIST } from '@/lib/timezone-utils';

const relativeTime = getRelativeTimeIST(someDate); // "2 hours ago"
```

### Using in Components
```typescript
import { formatDate } from '@/lib/format-utils';

// In your component
<p>Created: {formatDate(createdAt)}</p>
```

## Migration Notes

### Before
```typescript
// Old way - no timezone specified
const date = new Date();
const formatted = date.toLocaleDateString();
```

### After
```typescript
// New way - explicit IST timezone
import { formatDateIST, getNowIST } from '@/lib/timezone-utils';

const date = getNowIST();
const formatted = formatDateIST(date);
```

## Best Practices

1. **Always use timezone utilities** - Import from `timezone-utils.ts` instead of using `new Date()` directly
2. **Consistent formatting** - Use the provided format functions for consistency
3. **Date ranges** - Use the range functions for accurate start/end of day/month calculations
4. **Display to users** - All dates shown to users should be in IST
5. **Database storage** - Store dates in UTC in the database, convert to IST for display

## Testing

When testing date-related functionality:
1. Verify dates are displayed in IST
2. Check that date ranges use IST boundaries
3. Ensure relative times are calculated correctly
4. Test edge cases around midnight IST

## Common Pitfalls to Avoid

1. ❌ Don't use `new Date()` without timezone context
2. ❌ Don't use `toLocaleDateString()` without timezone parameter
3. ❌ Don't assume server timezone matches IST
4. ✅ Always use the timezone utilities
5. ✅ Always specify `timeZone: 'Asia/Kolkata'` when using Intl.DateTimeFormat

## React Components Hook

**File**: `src/hooks/useDateFormat.ts`

A custom React hook for consistent date formatting in components:

```typescript
import { useDateFormat } from '@/hooks/useDateFormat';

function MyComponent() {
  const { formatDate, formatDateTime, formatTime, formatRelativeTime } = useDateFormat();
  
  return (
    <div>
      <p>Date: {formatDate(someDate)}</p>
      <p>DateTime: {formatDateTime(someDate)}</p>
      <p>Time: {formatTime(someDate)}</p>
      <p>Relative: {formatRelativeTime(someDate)}</p>
    </div>
  );
}
```

## Check-in/Check-out Times

All attendance-related timestamps now use IST:

- **Staff check-in times** - Recorded in IST
- **Staff check-out times** - Recorded in IST
- **Member check-in times** - Recorded in IST
- **Attendance exports** - Formatted in IST
- **Duplicate check-in messages** - Display time in IST

## Files Modified

### Core Utilities
- `src/lib/timezone-utils.ts` (NEW)
- `src/lib/format-utils.ts`
- `src/lib/utils.ts`
- `src/hooks/useDateFormat.ts` (NEW)

### Server Utilities
- `src/server/utils/dashboard.ts`

### Services
- `src/server/services/qr/attendanceService.ts`
- `src/server/services/gym/staff/attendanceService.ts`
- `src/server/services/member/measurementService.ts`
- `src/server/services/platform/pdfGenerationService.ts`

### UI Components
- `src/app/(main)/invitations/accept/[id]/page.tsx`
- `src/lib/whatsapp-invitation-templates.ts`

## Future Enhancements

1. Migrate all React components to use `useDateFormat` hook
2. Add timezone selection for multi-region support
3. Add timezone conversion utilities for international users
4. Add date picker components with IST default
5. Add automated tests for timezone handling
6. Create a global date formatting configuration
