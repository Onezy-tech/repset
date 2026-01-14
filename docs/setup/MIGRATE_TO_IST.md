# Migration Guide: Converting to IST Timezone

This guide helps you migrate existing code to use IST (Indian Standard Time) consistently.

## Quick Reference

### ❌ Before (Avoid)
```typescript
// Don't use these without timezone
new Date().toLocaleDateString()
new Date().toLocaleString()
new Date().toLocaleTimeString()
```

### ✅ After (Use these)

#### In React Components
```typescript
import { useDateFormat } from '@/hooks/useDateFormat';

function MyComponent() {
  const { formatDate, formatDateTime, formatTime } = useDateFormat();
  
  return <p>{formatDate(someDate)}</p>;
}
```

#### In Server Code
```typescript
import { formatDateIST, formatDateTimeIST, getNowIST } from '@/lib/timezone-utils';

// Get current time in IST
const now = getNowIST();

// Format dates
const dateStr = formatDateIST(someDate);
const dateTimeStr = formatDateTimeIST(someDate);
```

#### In Utility Functions
```typescript
import { formatDate, formatDateTime } from '@/lib/format-utils';

const formatted = formatDate(someDate); // Already uses IST
```

## Common Patterns

### 1. Displaying Dates in Components

**Before:**
```typescript
<p>{new Date(createdAt).toLocaleDateString()}</p>
```

**After:**
```typescript
import { useDateFormat } from '@/hooks/useDateFormat';

function Component() {
  const { formatDate } = useDateFormat();
  return <p>{formatDate(createdAt)}</p>;
}
```

### 2. Recording Timestamps

**Before:**
```typescript
const timestamp = new Date();
```

**After:**
```typescript
import { getNowIST } from '@/lib/timezone-utils';

const timestamp = getNowIST();
// Or for database operations:
const timestamp = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
```

### 3. Date Ranges

**Before:**
```typescript
const startOfDay = new Date();
startOfDay.setHours(0, 0, 0, 0);
```

**After:**
```typescript
import { getStartOfDayIST, getEndOfDayIST } from '@/lib/timezone-utils';

const startOfDay = getStartOfDayIST();
const endOfDay = getEndOfDayIST();
```

### 4. Formatting in Server Responses

**Before:**
```typescript
return {
  date: someDate.toISOString(),
  formatted: someDate.toLocaleDateString()
};
```

**After:**
```typescript
import { formatDateIST, toISOStringIST } from '@/lib/timezone-utils';

return {
  date: toISOStringIST(someDate),
  formatted: formatDateIST(someDate)
};
```

### 5. Check-in/Check-out Times

**Before:**
```typescript
checkInTime: new Date()
```

**After:**
```typescript
checkInTime: new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
```

## Component-Specific Examples

### Attendance Display
```typescript
import { useDateFormat } from '@/hooks/useDateFormat';

function AttendanceCard({ attendance }) {
  const { formatDate, formatTime } = useDateFormat();
  
  return (
    <div>
      <p>Date: {formatDate(attendance.date)}</p>
      <p>Check-in: {formatTime(attendance.checkInTime)}</p>
      <p>Check-out: {formatTime(attendance.checkOutTime)}</p>
    </div>
  );
}
```

### Invoice Display
```typescript
import { useDateFormat } from '@/hooks/useDateFormat';

function InvoiceCard({ invoice }) {
  const { formatDate } = useDateFormat();
  
  return (
    <div>
      <p>Issue Date: {formatDate(invoice.issueDate)}</p>
      <p>Due Date: {formatDate(invoice.dueDate)}</p>
    </div>
  );
}
```

### Payment History
```typescript
import { useDateFormat } from '@/hooks/useDateFormat';

function PaymentHistory({ payments }) {
  const { formatDateTime } = useDateFormat();
  
  return (
    <ul>
      {payments.map(payment => (
        <li key={payment.id}>
          {formatDateTime(payment.createdAt)} - ₹{payment.amount}
        </li>
      ))}
    </ul>
  );
}
```

## Testing Your Changes

1. **Visual Check**: Verify dates display correctly in IST
2. **Edge Cases**: Test around midnight IST (00:00)
3. **Date Ranges**: Ensure start/end of day calculations are correct
4. **Exports**: Check CSV/PDF exports show IST times
5. **Relative Times**: Verify "X hours ago" calculations

## Checklist for Migration

- [ ] Replace `new Date()` with `getNowIST()` where appropriate
- [ ] Replace `toLocaleDateString()` with `formatDateIST()` or `useDateFormat()`
- [ ] Replace `toLocaleString()` with `formatDateTimeIST()` or `useDateFormat()`
- [ ] Update date range calculations to use IST helpers
- [ ] Update check-in/check-out timestamp recording
- [ ] Update attendance exports
- [ ] Update PDF generation
- [ ] Update email templates
- [ ] Update WhatsApp templates
- [ ] Test all date displays in UI

## Need Help?

Refer to:
- `docs/TIMEZONE_IST_IMPLEMENTATION.md` - Full implementation guide
- `src/lib/timezone-utils.ts` - All available utilities
- `src/hooks/useDateFormat.ts` - React component hook
